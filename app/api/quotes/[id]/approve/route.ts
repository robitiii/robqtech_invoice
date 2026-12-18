import { clerkClient } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { getUserEntitlements } from "@/lib/entitlements";
import {
  calculateInvoiceTotals,
  formatCurrency,
  formatDisplayDate,
  getDocumentHeading,
} from "@/lib/invoice-utils";
import {
  checkRateLimit,
  escapeHtml,
  getClientIp,
  sanitizeCustomDomain,
  sanitizeHttpsUrl,
} from "@/lib/security";
import { BusinessProfile, Invoice } from "@/types/invoice";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`approve:${ip}:${id}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many approval attempts. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let approverName = "";
  try {
    const body = (await req.json().catch(() => ({}))) as {
      approverName?: string;
    };
    approverName = (body.approverName ?? "").trim().slice(0, 120);
  } catch {
    // optional body
  }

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

  const quote = row.payload_json as Invoice;
  const finalApprover = (approverName || quote.client.name || "Client").slice(0, 120);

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
    newInvoiceDocNo = quote.documentNumber.startsWith("QTE-")
      ? quote.documentNumber.replace(/^QTE-/, "INV-")
      : quote.documentNumber.startsWith("QT-")
      ? quote.documentNumber.replace(/^QT-/, "INV-")
      : `INV-${quote.documentNumber}`;

    const now = new Date();
    const issueDate = now.toISOString().slice(0, 10);
    const dueDate = new Date(now.getTime() + 7 * 86400000)
      .toISOString()
      .slice(0, 10);

    const safePayUrl = sanitizeHttpsUrl(quote.payNowUrl);
    const newInvoice: Invoice = {
      ...quote,
      id: newInvoiceId,
      documentType: quote.vatRegistered ? "TAX_INVOICE" : "INVOICE",
      status: "SENT",
      documentNumber: newInvoiceDocNo,
      payNowUrl: safePayUrl ?? "",
      issueDate,
      dueDate,
      dueDatePreset: "NET_7",
      updatedAt: now.toISOString(),
    };

    const totals = calculateInvoiceTotals(newInvoice);
    const totalCents = Math.round(totals.total * 100);
    const paymentLinkUrl = newInvoice.payNowEnabled ? safePayUrl : null;

    await sql`
      INSERT INTO invoices (
        id, user_id, document_number, document_type, status,
        client_name, client_email, currency, total_cents,
        payload_json, payment_link_url, due_date, sent_at, updated_at
      )
      VALUES (
        ${newInvoiceId},
        ${ownerId},
        ${newInvoiceDocNo},
        ${newInvoice.documentType},
        'SENT',
        ${newInvoice.client.name ?? ""},
        ${newInvoice.client.email ?? ""},
        ${newInvoice.currency},
        ${totalCents},
        ${JSON.stringify(newInvoice)}::jsonb,
        ${paymentLinkUrl},
        ${dueDate}::date,
        NOW(),
        NOW()
      )
    `;

    newInvoiceUrl = `${baseUrl}/i/${newInvoiceId}`;
  }

  // Mark Quote as approved (and link converted invoice if created)
  const updatedQuote: Invoice = {
    ...quote,
    approvedAt: new Date().toISOString(),
    approvedBy: finalApprover,
    convertedInvoiceId: newInvoiceId,
  };

  await sql`
    UPDATE invoices
    SET
      approved_at = NOW(),
      approved_by = ${finalApprover},
      converted_invoice_id = ${newInvoiceId},
      payload_json = ${JSON.stringify(updatedQuote)}::jsonb,
      updated_at = NOW()
    WHERE id = ${id}
  `;

  // Create in-app notification for the business owner
  const notifId = `ntf_${crypto.randomUUID().slice(0, 12)}`;
  const notifTitle = `Quote #${quote.documentNumber} approved by ${finalApprover}`;
  const notifBody = autoConvert
    ? `Invoice #${newInvoiceDocNo} was automatically created and sent to the client.`
    : `Review and convert Quote #${quote.documentNumber} to an invoice from your Quotes tab.`;

  await sql`
    INSERT INTO notifications (id, user_id, title, body, client_id)
    VALUES (${notifId}, ${ownerId}, ${notifTitle}, ${notifBody}, ${null})
  `.catch(() => {});

  // Send emails via Resend (owner notification + client invoice link if autoConvert)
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
          subject: `Quote #${quote.documentNumber} Approved by ${finalApprover} (${amountLabel})`,
          html: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
              <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                <div style="height:6px;background:#1a73e8;"></div>
                <div style="padding:24px;">
                  <p style="margin:0 0 6px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#065f46;">
                    Quotation Approved
                  </p>
                  <h1 style="margin:0 0 12px;font-size:20px;color:#0f172a;">
                    ${safeApprover} approved Quote #${safeQuoteNo} (${safeAmount})
                  </h1>
                  <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">
                    ${
                      autoConvert && newInvoiceUrl
                        ? `An invoice (<strong>#${safeNewInvNo}</strong>) was automatically issued and shared with the client.`
                        : `Open your Dashboard Quotes tab to review and convert this quotation into an invoice.`
                    }
                  </p>
                  <p style="margin:20px 0 0;">
                    <a href="${safeNewInvUrl}" style="display:inline-block;padding:12px 20px;background:#1a73e8;color:#ffffff;text-decoration:none;border-radius:8px;font-size:13px;font-weight:700;">
                      ${autoConvert ? `View Invoice #${safeNewInvNo}` : "Open Dashboard"}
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
      const safeHeading = escapeHtml(invHeading);
      const safeClientName = escapeHtml(quote.client.name || "there");
      const safeSender = escapeHtml(senderName);
      const safeDueStr = escapeHtml(dueStr);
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
          subject: `${invHeading} #${newInvoiceDocNo} from ${senderName} (${amountLabel})`,
          html: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
              <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                <div style="height:6px;background:#1a73e8;"></div>
                <div style="padding:24px;">
                  <p style="margin:0 0 6px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#1a73e8;">
                    ${safeHeading} #${safeNewInvNo}
                  </p>
                  <h1 style="margin:0 0 12px;font-size:22px;color:#0f172a;">
                    ${safeAmount} <span style="font-size:14px;font-weight:500;color:#64748b;">due ${safeDueStr}</span>
                  </h1>
                  <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">
                    Hi ${safeClientName},<br/>
                    Thank you for approving Quote <strong>#${safeQuoteNo}</strong>. Your ${escapeHtml(invHeading.toLowerCase())} from <strong>${safeSender}</strong> is ready to view and pay below.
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
      approvedAt: new Date().toISOString(),
      approvedBy: finalApprover,
      invoiceId: newInvoiceId,
      invoiceUrl: newInvoiceId ? `/i/${newInvoiceId}` : null,
    },
    { status: 200 }
  );
}
