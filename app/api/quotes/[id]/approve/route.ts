import { clerkClient } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { nextDocumentNumber } from "@/lib/document-sequences";
import { getUserEntitlements } from "@/lib/entitlements";
import {
  calculateInvoiceTotals,
  calculateInvoiceTotalsCents,
  centsToRands,
  formatCurrency,
  formatDisplayDate,
  getDocumentHeading,
  splitTotalByPercentages,
} from "@/lib/invoice-utils";
import { stripInlineLogo, syncProfileLogoIfPresent } from "@/lib/logo-store";
import {
  checkRateLimit,
  escapeHtml,
  getClientIp,
  sanitizeCustomDomain,
  sanitizeHttpsUrl,
} from "@/lib/security";
import { computeSnapshotHash } from "@/lib/snapshots";
import { BusinessProfile, Invoice } from "@/types/invoice";

const MAX_SIGNATURE_BYTES = 150_000;

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ip = getClientIp(req.headers);
  const userAgent = (req.headers.get("user-agent") ?? "").slice(0, 300);
  const rl = checkRateLimit(`approve:${ip}:${id}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many approval attempts. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let body: {
    action?: "approve" | "request_revision";
    approverName?: string;
    approverEmail?: string;
    acceptedTerms?: boolean;
    signatureDataUrl?: string | null;
    revisionNote?: string;
  } = {};

  try {
    body = (await req.json().catch(() => ({}))) ?? {};
  } catch {
    body = {};
  }

  const action = body.action === "request_revision" ? "request_revision" : "approve";
  const approverName = (body.approverName ?? "").trim().slice(0, 120);
  const approverEmail = (body.approverEmail ?? "").trim().slice(0, 160);
  const revisionNote = (body.revisionNote ?? "").trim().slice(0, 1000);
  const acceptedTerms = Boolean(body.acceptedTerms);
  const rawSig =
    typeof body.signatureDataUrl === "string" &&
    body.signatureDataUrl.startsWith("data:image/png;base64,") &&
    body.signatureDataUrl.length <= MAX_SIGNATURE_BYTES
      ? body.signatureDataUrl
      : null;

  await ensureSchema();
  const sql = getSql();

  const rows = await sql`
    SELECT id, user_id, document_number, document_type, payload_json,
           payment_link_url, approved_at, approved_by, converted_invoice_id
    FROM invoices
    WHERE id = ${id}
    LIMIT 1
  `;

  if (rows.length === 0) {
    return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
  }

  const row = rows[0];
  if (String(row.document_type) !== "QUOTE") {
    return NextResponse.json(
      { error: "Only quotations can be approved." },
      { status: 400 }
    );
  }

  const ownerId = String(row.user_id);
  const entitlements = await getUserEntitlements(ownerId);
  if (entitlements.plan !== "PRO") {
    return NextResponse.json(
      {
        code: "PRO_REQUIRED",
        error: "Client quote approval requires a Pro account.",
      },
      { status: 403 }
    );
  }

  const quote = row.payload_json as Invoice;
  const snapshotHash = computeSnapshotHash(quote);

  // Branch 1: Request Revision
  if (action === "request_revision") {
    if (!revisionNote) {
      return NextResponse.json(
        { error: "Please include a short note describing the requested change." },
        { status: 400 }
      );
    }

    const accId = `acc_${crypto.randomUUID().slice(0, 16)}`;
    await sql`
      INSERT INTO quote_acceptances (
        id, quote_id, owner_id, action, signer_name, signer_email,
        accepted_terms, revision_note, snapshot_hash, ip_address, user_agent
      )
      VALUES (
        ${accId}, ${id}, ${ownerId}, 'revision_requested',
        ${approverName || quote.client.name || "Client"},
        ${approverEmail || quote.client.email || ""},
        FALSE, ${revisionNote}, ${snapshotHash}, ${ip}, ${userAgent}
      )
    `;

    await sql`
      INSERT INTO notifications (id, user_id, title, body, client_id)
      VALUES (
        ${`ntf_${crypto.randomUUID().slice(0, 12)}`},
        ${ownerId},
        ${`Revision requested on Quote ${quote.documentNumber}`},
        ${`${approverName || "Client"}: ${revisionNote}`},
        ${null}
      )
    `.catch(() => {});

    return NextResponse.json(
      { ok: true, action: "revision_requested" },
      { status: 200 }
    );
  }

  // Branch 2: Approve Quote (strict audit fields)
  if (!acceptedTerms) {
    return NextResponse.json(
      { error: "Please accept the quotation terms before approving." },
      { status: 400 }
    );
  }
  if (!approverName) {
    return NextResponse.json(
      { error: "Please enter your full name to sign and approve this quote." },
      { status: 400 }
    );
  }

  // Idempotency guard: never create duplicate invoices if already approved
  if (row.approved_at || row.converted_invoice_id) {
    const existingConvId = row.converted_invoice_id
      ? String(row.converted_invoice_id)
      : null;
    return NextResponse.json(
      {
        ok: true,
        alreadyApproved: true,
        approvedAt: row.approved_at ? String(row.approved_at) : null,
        approvedBy: row.approved_by ? String(row.approved_by) : null,
        invoiceId: existingConvId,
        invoiceUrl: existingConvId ? `/i/${existingConvId}` : null,
      },
      { status: 200 }
    );
  }

  const finalApprover = approverName.slice(0, 120);
  const nowIso = new Date().toISOString();

  // Log auditable acceptance record
  const accId = `acc_${crypto.randomUUID().slice(0, 16)}`;
  await sql`
    INSERT INTO quote_acceptances (
      id, quote_id, owner_id, action, signer_name, signer_email,
      accepted_terms, signature_data_url, snapshot_hash, ip_address, user_agent
    )
    VALUES (
      ${accId}, ${id}, ${ownerId}, 'approved',
      ${finalApprover},
      ${approverEmail || quote.client.email || ""},
      TRUE,
      ${rawSig},
      ${snapshotHash},
      ${ip},
      ${userAgent}
    )
  `;

  // Check owner's dashboard setting: autoConvertApprovedQuotes (defaults to true)
  const profRows = await sql`
    SELECT profile_json
    FROM business_profiles
    WHERE user_id = ${ownerId}
    LIMIT 1
  `;
  const ownerProfile = (profRows[0]?.profile_json ?? null) as
    | BusinessProfile
    | null;
  const autoConvert = ownerProfile?.autoConvertApprovedQuotes !== false;

  const safeDomain = sanitizeCustomDomain(
    ownerProfile?.customDomain ?? quote.sender.customDomain
  );
  const baseUrl = safeDomain ? `https://${safeDomain}` : req.nextUrl.origin;

  let newInvoiceId: string | null = null;
  let newInvoiceDocNo: string | null = null;
  let newInvoiceUrl: string | null = null;

  if (autoConvert) {
    newInvoiceId = `inv_${crypto.randomUUID()}`;
    newInvoiceDocNo = await nextDocumentNumber(ownerId, "INVOICE");

    const quoteTotalsCents = calculateInvoiceTotalsCents(quote);
    const contractTotalCents = quoteTotalsCents.totalCents;
    const hasMilestones =
      Array.isArray(quote.milestones) && quote.milestones.length > 1;

    let thisDueCents = contractTotalCents;
    let remainingUnbilledCents = 0;
    let scheduleLabel: string | undefined;
    let firstScheduleId: string | null = null;

    if (hasMilestones && quote.milestones) {
      const pcts = quote.milestones.map((m) => Number(m.percentage));
      let splitCents: number[] = [];
      try {
        splitCents = splitTotalByPercentages(contractTotalCents, pcts);
      } catch {
        splitCents = [];
      }

      if (splitCents.length === quote.milestones.length) {
        for (let i = 0; i < quote.milestones.length; i++) {
          const schedId = `sch_${crypto.randomUUID().slice(0, 16)}`;
          const m = quote.milestones[i];
          await sql`
            INSERT INTO payment_schedules (
              id, user_id, quote_id, sort_order, label, percentage, amount_cents, due_label, status
            )
            VALUES (
              ${schedId}, ${ownerId}, ${id}, ${i}, ${m.label}, ${Number(m.percentage)},
              ${splitCents[i]}, ${m.dueLabel ?? ""}, ${i === 0 ? "invoiced" : "planned"}
            )
          `;
          if (i === 0) {
            firstScheduleId = schedId;
            thisDueCents = splitCents[0];
            remainingUnbilledCents = Math.max(0, contractTotalCents - splitCents[0]);
            scheduleLabel = `${m.label} (${m.percentage}%)`;
          }
        }
      }
    }

    const issueDate = nowIso.slice(0, 10);
    const dueDate = firstScheduleId
      ? issueDate
      : new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const safePayUrl = sanitizeHttpsUrl(quote.payNowUrl);

    const items = firstScheduleId
      ? [
          {
            id: `li-${crypto.randomUUID().slice(0, 8)}`,
            description: `${scheduleLabel} - Ref Quote ${quote.documentNumber}`,
            quantity: 1,
            unitRate: quote.vatRegistered
              ? centsToRands(Math.round((thisDueCents * 100) / 115))
              : centsToRands(thisDueCents),
            taxable: quote.vatRegistered,
          },
        ]
      : quote.items;

    if (quote.sender?.logoDataUrl?.startsWith("data:image/")) {
      await syncProfileLogoIfPresent(ownerId, quote.sender, true);
    }

    const newInvoice: Invoice = stripInlineLogo({
      ...quote,
      id: newInvoiceId,
      documentType: quote.vatRegistered ? "TAX_INVOICE" : "INVOICE",
      status: firstScheduleId ? "DEPOSIT_DUE" : "SENT",
      documentNumber: newInvoiceDocNo,
      payNowUrl: safePayUrl ?? "",
      issueDate,
      dueDate,
      dueDatePreset: firstScheduleId ? "ON_RECEIPT" : "NET_7",
      items,
      discountValue: firstScheduleId ? 0 : quote.discountValue,
      amountPaid: 0,
      sourceQuoteId: id,
      paymentSummary: firstScheduleId
        ? {
            contractTotalCents,
            previouslyInvoicedCents: 0,
            previouslyPaidCents: 0,
            thisInvoiceDueCents: thisDueCents,
            remainingUnbilledCents,
            scheduleLabel,
          }
        : undefined,
      issuedAt: nowIso,
      updatedAt: nowIso,
    });

    const invSnapshotHash = computeSnapshotHash(newInvoice);
    newInvoice.snapshotHash = invSnapshotHash;
    const cachedPdfKey = `pdf/${ownerId}/${newInvoiceId}/${invSnapshotHash.slice(0, 12)}.pdf`;
    const paymentLinkUrl = newInvoice.payNowEnabled ? safePayUrl : null;

    await sql`
      INSERT INTO invoices (
        id, user_id, document_number, document_type, status,
        client_name, client_email, currency, total_cents,
        payload_json, payment_link_url, due_date, sent_at,
        issued_at, snapshot_hash, snapshot_json, cached_pdf_key,
        source_quote_id, template_key, updated_at
      )
      VALUES (
        ${newInvoiceId},
        ${ownerId},
        ${newInvoiceDocNo},
        ${newInvoice.documentType},
        ${newInvoice.status},
        ${newInvoice.client.name ?? ""},
        ${newInvoice.client.email ?? ""},
        ${newInvoice.currency},
        ${thisDueCents},
        ${JSON.stringify(newInvoice)}::jsonb,
        ${paymentLinkUrl},
        ${dueDate}::date,
        NOW(),
        ${nowIso}::timestamptz,
        ${invSnapshotHash},
        ${JSON.stringify(newInvoice)}::jsonb,
        ${cachedPdfKey},
        ${id},
        ${newInvoice.templateKey ?? "clean"},
        NOW()
      )
    `;

    if (firstScheduleId) {
      await sql`
        UPDATE payment_schedules
        SET invoice_id = ${newInvoiceId}
        WHERE id = ${firstScheduleId} AND user_id = ${ownerId}
      `;
    }

    newInvoiceUrl = `${baseUrl}/i/${newInvoiceId}`;
  }

  // Mark Quote as APPROVED & locked
  if (quote.sender?.logoDataUrl?.startsWith("data:image/")) {
    await syncProfileLogoIfPresent(ownerId, quote.sender, true);
  }
  const updatedQuote: Invoice = stripInlineLogo({
    ...quote,
    status: "APPROVED",
    approvedAt: nowIso,
    approvedBy: finalApprover,
    convertedInvoiceId: newInvoiceId,
    snapshotHash,
  });

  await sql`
    UPDATE invoices
    SET
      status = 'APPROVED',
      approved_at = NOW(),
      approved_by = ${finalApprover},
      converted_invoice_id = ${newInvoiceId},
      snapshot_hash = COALESCE(snapshot_hash, ${snapshotHash}),
      payload_json = ${JSON.stringify(updatedQuote)}::jsonb,
      updated_at = NOW()
    WHERE id = ${id}
  `;

  // In-app notification for the owner
  await sql`
    INSERT INTO notifications (id, user_id, title, body, client_id)
    VALUES (
      ${`ntf_${crypto.randomUUID().slice(0, 12)}`},
      ${ownerId},
      ${`Quote ${quote.documentNumber} approved by ${finalApprover}`},
      ${
        autoConvert
          ? `Invoice ${newInvoiceDocNo} was automatically issued and sent to the client.`
          : `Review and convert Quote ${quote.documentNumber} from your Quotes tab.`
      },
      ${null}
    )
  `.catch(() => {});

  // Resend emails (owner notification + client invoice link)
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    let ownerEmail = ownerProfile?.email || quote.sender.email;
    if (!ownerEmail) {
      try {
        const clerk = await clerkClient();
        const ownerUser = await clerk.users.getUser(ownerId);
        ownerEmail =
          ownerUser.primaryEmailAddress?.emailAddress ??
          ownerUser.emailAddresses?.[0]?.emailAddress ??
          "";
      } catch {
        // ignore Clerk lookup errors
      }
    }
    const totals = calculateInvoiceTotals(quote);
    const amountLabel = formatCurrency(totals.total, quote.currency);
    const senderName =
      ownerProfile?.name || quote.sender.name || "RobQTech Billing";
    const fromEmail =
      process.env.RESEND_FROM_EMAIL ||
      "RobQTech Billing <onboarding@resend.dev>";

    const safeApprover = escapeHtml(finalApprover);
    const safeQuoteNo = escapeHtml(quote.documentNumber);
    const safeAmount = escapeHtml(amountLabel);
    const safeNewInvNo = escapeHtml(newInvoiceDocNo);
    const safeNewInvUrl = escapeHtml(newInvoiceUrl || `${req.nextUrl.origin}/dashboard`);
    const safeHashShort = escapeHtml(snapshotHash.slice(0, 16));

    if (ownerEmail) {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [ownerEmail],
          subject: `Quote ${quote.documentNumber} Approved by ${finalApprover} (${amountLabel})`,
          html: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
              <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                <div style="height:6px;background:#1a73e8;"></div>
                <div style="padding:24px;">
                  <p style="margin:0 0 6px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#065f46;">
                    Quotation Approved
                  </p>
                  <h1 style="margin:0 0 12px;font-size:20px;color:#0f172a;">
                    ${safeApprover} approved Quote ${safeQuoteNo} (${safeAmount})
                  </h1>
                  <p style="margin:0 0 12px;font-size:12px;color:#64748b;font-family:monospace;">
                    Audit Snapshot: ${safeHashShort}
                  </p>
                  <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">
                    ${
                      autoConvert && newInvoiceUrl
                        ? `Invoice <strong>${safeNewInvNo}</strong> was automatically issued and shared with the client.`
                        : `Open your Dashboard Quotes tab to review and convert this quotation.`
                    }
                  </p>
                  <p style="margin:20px 0 0;">
                    <a href="${safeNewInvUrl}" style="display:inline-block;padding:12px 20px;background:#1a73e8;color:#ffffff;text-decoration:none;border-radius:8px;font-size:13px;font-weight:700;">
                      ${autoConvert ? `View Invoice ${safeNewInvNo}` : "Open Dashboard"}
                    </a>
                  </p>
                </div>
              </div>
            </div>
          `,
        }),
      }).catch(() => {});
    }

    if (autoConvert && newInvoiceUrl && quote.client.email) {
      const invHeading = getDocumentHeading(
        quote.vatRegistered ? "TAX_INVOICE" : "INVOICE",
        quote.vatRegistered
      );
      const dueStr = formatDisplayDate(
        new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
      );
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          ...(ownerEmail ? { reply_to: ownerEmail } : {}),
          to: [quote.client.email],
          subject: `${invHeading} ${newInvoiceDocNo} from ${senderName} (${amountLabel})`,
          html: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
              <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                <div style="height:6px;background:#1a73e8;"></div>
                <div style="padding:24px;">
                  <p style="margin:0 0 6px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#1a73e8;">
                    ${escapeHtml(invHeading)} ${safeNewInvNo}
                  </p>
                  <h1 style="margin:0 0 12px;font-size:22px;color:#0f172a;">
                    ${safeAmount} <span style="font-size:14px;font-weight:500;color:#64748b;">due ${escapeHtml(dueStr)}</span>
                  </h1>
                  <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">
                    Hi ${escapeHtml(quote.client.name || "there")},<br/>
                    Thank you for approving Quote <strong>${safeQuoteNo}</strong>. Your ${escapeHtml(invHeading.toLowerCase())} from <strong>${escapeHtml(senderName)}</strong> is ready to view and pay below.
                  </p>
                  <p style="margin:22px 0;">
                    <a href="${safeNewInvUrl}" style="display:inline-block;padding:12px 22px;background:#1a73e8;color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:700;">
                      View &amp; Pay Invoice
                    </a>
                  </p>
                </div>
              </div>
            </div>
          `,
        }),
      }).catch(() => {});
    }
  }

  return NextResponse.json(
    {
      ok: true,
      autoConverted: autoConvert,
      approvedAt: nowIso,
      approvedBy: finalApprover,
      snapshotHash,
      invoiceId: newInvoiceId,
      invoiceUrl: newInvoiceId ? `/i/${newInvoiceId}` : null,
    },
    { status: 200 }
  );
}
