import {
  calculateInvoiceTotals,
  formatCurrency,
  formatDisplayDate,
  getDocumentHeading,
} from "./invoice-utils";
import {
  escapeHtml,
  sanitizeCustomDomain,
  sanitizeHexColor,
  sanitizeHttpsUrl,
} from "./security";
import { Invoice } from "@/types/invoice";

export async function sendInvoiceReminderEmail({
  invoice,
  origin,
  reminderNumber,
}: {
  invoice: Invoice;
  origin: string;
  reminderNumber: number;
}): Promise<{ ok: boolean; error?: string }> {
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    console.error("RESEND_API_KEY is not configured.");
    return {
      ok: false,
      error:
        "Email delivery is currently unavailable. Please reach out to the RobQTech team at https://robqtech.co.za/ticket for assistance.",
    };
  }
  if (!invoice.client.email) {
    return { ok: false, error: "Client email is missing on this invoice." };
  }

  const safeDomain = sanitizeCustomDomain(invoice.sender.customDomain);
  const shareUrl = `${safeDomain ? `https://${safeDomain}` : origin}/i/${invoice.id}`;

  const totals = calculateInvoiceTotals(invoice);
  const heading = getDocumentHeading(invoice.documentType, invoice.vatRegistered);
  const amountDue = formatCurrency(totals.balanceDue, invoice.currency);
  const dueDateLabel = formatDisplayDate(invoice.dueDate);
  const senderName = invoice.sender.name || "RobQTech Billing";
  const accent = sanitizeHexColor(invoice.accentColor, "#0284c7");

  const safeHeading = escapeHtml(heading);
  const safeDocNum = escapeHtml(invoice.documentNumber);
  const safeAmount = escapeHtml(amountDue);
  const safeDue = escapeHtml(dueDateLabel);
  const safeClient = escapeHtml(invoice.client.name || "there");
  const safeSender = escapeHtml(senderName);
  const safeShareUrl = escapeHtml(shareUrl);
  const safePayUrl = sanitizeHttpsUrl(invoice.payNowUrl);
  const safeBank = escapeHtml(invoice.sender.bankName);
  const safeAcc = escapeHtml(invoice.sender.accountNumber);
  const safeBranch = escapeHtml(invoice.sender.branchCode || "—");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `remind-${invoice.id}-${reminderNumber}-${new Date().toISOString().slice(0, 10)}`,
    },
    body: JSON.stringify({
      from:
        process.env.RESEND_FROM_EMAIL ||
        "RobQTech Billing <accounts@billing.robqtech.co.za>",
      ...(invoice.sender.email ? { reply_to: invoice.sender.email } : {}),
      to: [invoice.client.email],
      subject: `Payment Reminder: ${heading} ${invoice.documentNumber} (${amountDue} overdue)`,
      html: `
        <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
          <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
            <div style="height:6px;background:#e11d48;"></div>
            <div style="padding:24px;">
              <p style="margin:0 0 6px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#e11d48;">
                Payment Reminder &bull; ${safeHeading} #${safeDocNum}
              </p>
              <h1 style="margin:0 0 14px;font-size:22px;color:#0f172a;">
                ${safeAmount} <span style="font-size:14px;font-weight:500;color:#64748b;">was due ${safeDue}</span>
              </h1>
              <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">
                Hi ${safeClient},<br/>
                This is a friendly follow-up from <strong>${safeSender}</strong> regarding ${safeHeading} <strong>#${safeDocNum}</strong>. If you have already made payment, please disregard this reminder.
              </p>
              <p style="margin:24px 0;">
                <a href="${safeShareUrl}" style="display:inline-block;padding:12px 22px;background:${accent};color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:700;">
                  View &amp; Pay Invoice
                </a>
              </p>
              ${
                invoice.payNowEnabled && safePayUrl
                  ? `<p style="margin:0 0 12px;font-size:13px;color:#334155;">Direct Payment Link: <a href="${escapeHtml(safePayUrl)}" style="color:#0284c7;">${escapeHtml(safePayUrl)}</a></p>`
                  : ""
              }
              ${
                invoice.sender.showEftDetails &&
                invoice.sender.bankName &&
                invoice.sender.accountNumber
                  ? `<div style="margin-top:18px;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12px;color:#475569;">
                      <strong style="color:#0f172a;">SA EFT Details:</strong><br/>
                      ${safeBank} &bull; Acc: ${safeAcc} &bull; Branch: ${safeBranch} &bull; Ref: ${safeDocNum}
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

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error("Resend reminder email error:", res.status, errText);
    return {
      ok: false,
      error:
        "Unable to send reminder email right now. Please reach out to the RobQTech team at https://robqtech.co.za/ticket for assistance.",
    };
  }
  return { ok: true };
}
