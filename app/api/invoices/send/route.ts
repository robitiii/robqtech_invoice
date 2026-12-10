import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { getUserEntitlements } from "@/lib/entitlements";
import {
  calculateInvoiceTotals,
  formatCurrency,
  formatDisplayDate,
  getDocumentHeading,
} from "@/lib/invoice-utils";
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

    const invoiceId =
      inv.id === "draft-default"
        ? `inv_${crypto.randomUUID().slice(0, 12)}`
        : inv.id;

    const sentInvoice: Invoice = {
      ...inv,
      id: invoiceId,
      status: inv.status === "PAID" ? "PAID" : "SENT",
      updatedAt: new Date().toISOString(),
    };

    const totals = calculateInvoiceTotals(sentInvoice);
    const totalCents = Math.round(totals.total * 100);
    const payload = JSON.stringify(sentInvoice);
    const dueDate = sentInvoice.dueDate || null;

    await sql`
      INSERT INTO invoices (
        id, user_id, document_number, document_type, status,
        client_name, client_email, currency, total_cents,
        payload_json, payment_link_url, due_date, sent_at, updated_at
      )
      VALUES (
        ${invoiceId},
        ${userId},
        ${sentInvoice.documentNumber || "INV-001"},
        ${sentInvoice.documentType},
        ${sentInvoice.status},
        ${sentInvoice.client.name || ""},
        ${sentInvoice.client.email || ""},
        ${sentInvoice.currency},
        ${totalCents},
        ${payload}::jsonb,
        ${sentInvoice.payNowEnabled ? sentInvoice.payNowUrl || null : null},
        ${dueDate}::date,
        NOW(),
        NOW()
      )
      ON CONFLICT (id)
      DO UPDATE SET
        document_number = EXCLUDED.document_number,
        document_type = EXCLUDED.document_type,
        status = EXCLUDED.status,
        client_name = EXCLUDED.client_name,
        client_email = EXCLUDED.client_email,
        currency = EXCLUDED.currency,
        total_cents = EXCLUDED.total_cents,
        payload_json = EXCLUDED.payload_json,
        payment_link_url = EXCLUDED.payment_link_url,
        due_date = EXCLUDED.due_date,
        sent_at = NOW(),
        updated_at = NOW()
    `;

    const origin = req.nextUrl.origin;
    const rawDomain = (sentInvoice.sender.customDomain ?? "")
      .trim()
      .replace(/^https?:\/\//i, "")
      .replace(/\/+$/, "");
    const shareBase = rawDomain ? `https://${rawDomain}` : origin;
    const shareUrl = `${shareBase}/i/${invoiceId}`;

    // Optional Resend email delivery when RESEND_API_KEY is configured
    let emailSent = false;
    let emailError: string | null = null;
    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey && sentInvoice.client.email) {
      const heading = getDocumentHeading(
        sentInvoice.documentType,
        sentInvoice.vatRegistered
      );
      const amountDue = formatCurrency(
        totals.balanceDue,
        sentInvoice.currency
      );
      const dueDateLabel = formatDisplayDate(sentInvoice.dueDate);
      const accent = sentInvoice.accentColor || "#0284c7";
      const senderName = sentInvoice.sender.name || "RobQTech Billing";
      const idempotencyKey = `send-inv-${invoiceId}-${Date.now()}`;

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
            "RobQTech Billing <onboarding@resend.dev>",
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
                    ${heading} #${sentInvoice.documentNumber}
                  </p>
                  <h1 style="margin:0 0 16px;font-size:22px;color:#0f172a;">
                    ${amountDue} <span style="font-size:14px;font-weight:500;color:#64748b;">due by ${dueDateLabel}</span>
                  </h1>
                  <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">
                    Hi ${sentInvoice.client.name || "there"},<br/>
                    <strong>${senderName}</strong> has sent you an invoice. You can view, download the A4 PDF, or pay online using the button below.
                  </p>
                  <p style="margin:24px 0;">
                    <a href="${shareUrl}" style="display:inline-block;padding:12px 22px;background:${accent};color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:700;">
                      View &amp; Pay Invoice
                    </a>
                  </p>
                  ${
                    sentInvoice.payNowEnabled && sentInvoice.payNowUrl
                      ? `<p style="margin:0 0 12px;font-size:13px;color:#334155;">Direct Payment Link: <a href="${sentInvoice.payNowUrl}" style="color:#0284c7;">${sentInvoice.payNowUrl}</a></p>`
                      : ""
                  }
                  ${
                    sentInvoice.sender.showEftDetails &&
                    sentInvoice.sender.bankName &&
                    sentInvoice.sender.accountNumber
                      ? `<div style="margin-top:20px;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12px;color:#475569;">
                          <strong style="color:#0f172a;">SA EFT Details:</strong><br/>
                          ${sentInvoice.sender.bankName} &bull; Acc: ${sentInvoice.sender.accountNumber} &bull; Branch: ${sentInvoice.sender.branchCode || "—"} &bull; Ref: ${sentInvoice.documentNumber}
                          ${sentInvoice.sender.payShapId ? `<br/>PayShap ID: <strong>${sentInvoice.sender.payShapId}</strong>` : ""}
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
        const errBody = await emailRes.text().catch(() => "");
        console.warn("Resend email error:", emailRes.status, errBody);
        emailError =
          "Email delivery could not be completed. Please reach out to the RobQTech team at https://robqtech.co.za/ticket for assistance.";
      }
    }

    return NextResponse.json(
      {
        ok: true,
        invoice: sentInvoice,
        shareUrl,
        emailSent,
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
