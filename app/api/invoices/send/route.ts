import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { getUserEntitlements } from "@/lib/entitlements";
import {
  nextDocumentNumber,
  sequenceKindForDocumentType,
} from "@/lib/document-sequences";
import {
  calculateInvoiceTotals,
  calculateInvoiceTotalsCents,
  formatCurrency,
  formatDisplayDate,
  getDocumentHeading,
} from "@/lib/invoice-utils";
import { consumeEmailQuota, refundEmailQuota } from "@/lib/email-quota";
import {
  hydrateInvoiceLogo,
  stripInlineLogo,
  syncProfileLogoIfPresent,
} from "@/lib/logo-store";
import { computeSnapshotHash } from "@/lib/snapshots";
import { applyEntitlementsToInvoice } from "@/lib/plan-guard";
import {
  escapeHtml,
  sanitizeCustomDomain,
  sanitizeHexColor,
  sanitizeHttpsUrl,
} from "@/lib/security";
import { Invoice } from "@/types/invoice";

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const entitlements = await getUserEntitlements(userId);
  if (!entitlements.canSendToClient) {
    return NextResponse.json(
      {
        code: "PRO_REQUIRED",
        error:
          "Direct-to-client invoice delivery and hosted payment links require the Pro plan.",
      },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as { invoice?: Invoice };
    const inv = body.invoice;
    if (!inv) {
      return NextResponse.json(
        { error: "Missing invoice payload" },
        { status: 400 }
      );
    }

    await ensureSchema();
    const sql = getSql();

    const sanitized = applyEntitlementsToInvoice(inv, entitlements);
    const rawId = (sanitized.id || "").trim();
    const hasValidId =
      rawId !== "draft-default" && /^[a-zA-Z0-9_-]{4,64}$/.test(rawId);
    const invoiceId = hasValidId ? rawId : `inv_${crypto.randomUUID()}`;

    const existingRows = hasValidId
      ? await sql`
          SELECT document_number, issued_at, snapshot_hash
          FROM invoices
          WHERE id = ${invoiceId} AND user_id = ${userId}
          LIMIT 1
        `
      : [];
    const existingRow = existingRows[0] ?? null;
    const isAlreadyIssued = Boolean(existingRow?.issued_at);

    let finalDocNumber = sanitized.documentNumber || "DRAFT";
    if (isAlreadyIssued && existingRow?.document_number) {
      finalDocNumber = String(existingRow.document_number);
    } else if (!finalDocNumber || finalDocNumber.toUpperCase() === "DRAFT") {
      finalDocNumber = await nextDocumentNumber(
        userId,
        sequenceKindForDocumentType(sanitized.documentType)
      );
    }

    const nowIso = new Date().toISOString();
    const safePayNowUrl = sanitizeHttpsUrl(sanitized.payNowUrl);
    const sentInvoice: Invoice = {
      ...sanitized,
      id: invoiceId,
      documentNumber: finalDocNumber,
      payNowUrl: safePayNowUrl ?? "",
      status: sanitized.status === "PAID" ? "PAID" : "SENT",
      issuedAt: isAlreadyIssued
        ? String(existingRow!.issued_at)
        : sanitized.issuedAt ?? nowIso,
      updatedAt: nowIso,
    };

    const snapshotHash =
      isAlreadyIssued && existingRow?.snapshot_hash
        ? String(existingRow.snapshot_hash)
        : computeSnapshotHash(sentInvoice);
    sentInvoice.snapshotHash = snapshotHash;

    const syncedLogo = await syncProfileLogoIfPresent(
      userId,
      sentInvoice.sender.logoDataUrl,
      entitlements.plan === "PRO"
    );
    const dbInvoice = stripInlineLogo(sentInvoice);

    const totalsCents = calculateInvoiceTotalsCents(dbInvoice);
    const totals = calculateInvoiceTotals(dbInvoice);
    const totalCents = totalsCents.totalCents;
    const payload = JSON.stringify(dbInvoice);
    const dueDate = sentInvoice.dueDate || null;
    const cachedPdfKey = `pdf/${userId}/${invoiceId}/${snapshotHash.slice(0, 12)}.pdf`;

    const upserted = await sql`
      INSERT INTO invoices (
        id, user_id, document_number, document_type, status,
        client_name, client_email, currency, total_cents,
        payload_json, payment_link_url, due_date, sent_at,
        issued_at, snapshot_hash, snapshot_json, cached_pdf_key,
        template_key, updated_at
      )
      VALUES (
        ${invoiceId},
        ${userId},
        ${sentInvoice.documentNumber},
        ${sentInvoice.documentType},
        ${sentInvoice.status},
        ${sentInvoice.client.name || ""},
        ${sentInvoice.client.email || ""},
        ${sentInvoice.currency},
        ${totalCents},
        ${payload}::jsonb,
        ${sentInvoice.payNowEnabled ? safePayNowUrl : null},
        ${dueDate}::date,
        NOW(),
        ${sentInvoice.issuedAt}::timestamptz,
        ${snapshotHash},
        ${payload}::jsonb,
        ${cachedPdfKey},
        ${sentInvoice.templateKey ?? "clean"},
        NOW()
      )
      ON CONFLICT (id)
      DO UPDATE SET
        document_number = COALESCE(invoices.document_number, EXCLUDED.document_number),
        status = CASE WHEN invoices.status = 'PAID' THEN invoices.status ELSE EXCLUDED.status END,
        sent_at = NOW(),
        issued_at = COALESCE(invoices.issued_at, EXCLUDED.issued_at),
        snapshot_hash = COALESCE(invoices.snapshot_hash, EXCLUDED.snapshot_hash),
        snapshot_json = COALESCE(invoices.snapshot_json, EXCLUDED.snapshot_json),
        cached_pdf_key = COALESCE(invoices.cached_pdf_key, EXCLUDED.cached_pdf_key),
        payload_json = CASE WHEN invoices.issued_at IS NOT NULL THEN invoices.payload_json ELSE EXCLUDED.payload_json END,
        payment_link_url = EXCLUDED.payment_link_url,
        updated_at = NOW()
      WHERE invoices.user_id = ${userId}
      RETURNING id
    `;

    if (upserted.length === 0) {
      return NextResponse.json(
        { error: "Forbidden: invoice ID belongs to another account." },
        { status: 403 }
      );
    }

    const origin = req.nextUrl.origin;
    const safeDomain = sanitizeCustomDomain(sentInvoice.sender.customDomain);
    const shareBase = safeDomain ? `https://${safeDomain}` : origin;
    const shareUrl = `${shareBase}/i/${invoiceId}`;

    // Optional Resend email delivery when RESEND_API_KEY is configured
    let emailSent = false;
    let emailError: string | null = null;
    let emailQuotaExceeded = false;
    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey && sentInvoice.client.email) {
      const quota = await consumeEmailQuota(userId);
      if (!quota.allowed) {
        emailQuotaExceeded = true;
        emailError = `Monthly email fair-use limit reached (${quota.limit}/month). Your hosted link is saved and ready to share on WhatsApp.`;
      } else {
      const heading = getDocumentHeading(
        sentInvoice.documentType,
        sentInvoice.vatRegistered
      );
      const amountDue = formatCurrency(
        totals.balanceDue,
        sentInvoice.currency
      );
      const dueDateLabel = formatDisplayDate(sentInvoice.dueDate);
      const accent = sanitizeHexColor(sentInvoice.accentColor, "#0284c7");
      const senderName = sentInvoice.sender.name || "RobQTech Billing";
      const idempotencyKey = `send-inv-${invoiceId}-${Date.now()}`;

      const safeHeading = escapeHtml(heading);
      const safeDocNum = escapeHtml(sentInvoice.documentNumber);
      const safeAmount = escapeHtml(amountDue);
      const safeDue = escapeHtml(dueDateLabel);
      const safeClient = escapeHtml(sentInvoice.client.name || "there");
      const safeSender = escapeHtml(senderName);
      const safeShareUrl = escapeHtml(shareUrl);
      const safePayUrl = safePayNowUrl ? escapeHtml(safePayNowUrl) : "";
      const safeBank = escapeHtml(sentInvoice.sender.bankName);
      const safeAcc = escapeHtml(sentInvoice.sender.accountNumber);
      const safeBranch = escapeHtml(sentInvoice.sender.branchCode || "—");
      const safePayShap = escapeHtml(sentInvoice.sender.payShapId);

      const emailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          from:
            process.env.RESEND_FROM_EMAIL ||
            "RobQTech Billing <accounts@billing.robqtech.co.za>",
          ...(sentInvoice.sender.email
            ? { reply_to: sentInvoice.sender.email }
            : {}),
          to: [sentInvoice.client.email],
          subject: `${heading} ${sentInvoice.documentNumber} from ${senderName} — ${amountDue} Due`,
          html: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
              <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                <div style="height:6px;background:${accent};"></div>
                <div style="padding:24px;">
                  <p style="margin:0 0 4px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;">
                    ${safeHeading} #${safeDocNum}
                  </p>
                  <h1 style="margin:0 0 16px;font-size:22px;color:#0f172a;">
                    ${safeAmount} <span style="font-size:14px;font-weight:500;color:#64748b;">due by ${safeDue}</span>
                  </h1>
                  <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">
                    Hi ${safeClient},<br/>
                    <strong>${safeSender}</strong> has sent you an invoice. You can view, download the A4 PDF, or pay online using the button below.
                  </p>
                  <p style="margin:24px 0;">
                    <a href="${safeShareUrl}" style="display:inline-block;padding:12px 22px;background:${accent};color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:700;">
                      View &amp; Pay Invoice
                    </a>
                  </p>
                  ${
                    sentInvoice.payNowEnabled && safePayUrl
                      ? `<p style="margin:0 0 12px;font-size:13px;color:#334155;">Direct Payment Link: <a href="${safePayUrl}" style="color:#0284c7;">${safePayUrl}</a></p>`
                      : ""
                  }
                  ${
                    sentInvoice.sender.showEftDetails &&
                    sentInvoice.sender.bankName &&
                    sentInvoice.sender.accountNumber
                      ? `<div style="margin-top:20px;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12px;color:#475569;">
                          <strong style="color:#0f172a;">SA EFT Details:</strong><br/>
                          ${safeBank} &bull; Acc: ${safeAcc} &bull; Branch: ${safeBranch} &bull; Ref: ${safeDocNum}
                          ${sentInvoice.sender.payShapId ? `<br/>PayShap ID: <strong>${safePayShap}</strong>` : ""}
                        </div>`
                      : ""
                  }
                </div>
                <div style="padding:12px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:11px;color:#94a3b8;">
                  Sent via RobQTech Billing &bull; robqtech.co.za
                </div>
              </div>
            </div>
          `,
        }),
      });
      emailSent = emailRes.ok;
      if (!emailRes.ok) {
        await refundEmailQuota(userId);
        const errBody = await emailRes.text().catch(() => "");
        console.warn("Resend email error:", emailRes.status, errBody);
        emailError =
          "Email delivery could not be completed. Please reach out to the RobQTech team at https://robqtech.co.za/ticket for assistance.";
      }
      }
    }

    return NextResponse.json(
      {
        ok: true,
        invoice: hydrateInvoiceLogo(
          dbInvoice,
          syncedLogo ?? sentInvoice.sender.logoDataUrl
        ),
        shareUrl,
        emailSent,
        emailQuotaExceeded,
        emailError,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("POST /api/invoices/send error:", err);
    return NextResponse.json(
      { error: "Failed to send invoice" },
      { status: 500 }
    );
  }
}
