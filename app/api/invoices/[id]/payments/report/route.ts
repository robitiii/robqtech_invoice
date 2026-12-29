import { clerkClient } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { centsToRands, formatCurrency } from "@/lib/invoice-utils";
import { recomputeInvoicePaymentState } from "@/lib/payment-ledger";
import { checkRateLimit, escapeHtml, getClientIp } from "@/lib/security";
import { CurrencyCode } from "@/types/invoice";

/**
 * Public, rate-limited endpoint for hosted /i/[id] clients to report an EFT or
 * PayShap payment reference. Always enters as pending_verification — never marks PAID.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`payreport:${ip}:${id}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again in a minute." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    method?: "eft" | "payshap";
    reference?: string;
    amountCents?: number;
    note?: string;
  };

  const reference = (body.reference ?? "").trim().slice(0, 120);
  if (!reference) {
    return NextResponse.json(
      { error: "Please enter your EFT or PayShap payment reference." },
      { status: 400 }
    );
  }

  const method = body.method === "payshap" ? "payshap" : "eft";
  const note = (body.note ?? "").trim().slice(0, 300);

  await ensureSchema();
  const sql = getSql();

  const rows = await sql`
    SELECT
      i.id,
      i.user_id,
      i.document_number,
      i.client_name,
      i.client_email,
      i.currency,
      i.total_cents,
      i.amount_paid_cents,
      i.status,
      i.payload_json->'sender'->>'email' AS sender_email,
      bp.profile_json->>'email' AS profile_email,
      bp.profile_json->>'name' AS business_name
    FROM invoices i
    LEFT JOIN business_profiles bp ON bp.user_id = i.user_id
    WHERE i.id = ${id}
    LIMIT 1
  `;

  if (rows.length === 0) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const row = rows[0];
  const ownerId = String(row.user_id);
  const docNumber = String(row.document_number || id);
  const clientName = String(row.client_name || "").trim();
  const clientEmail = String(row.client_email || "").trim();
  const currency = String(row.currency || "ZAR") as CurrencyCode;
  const totalCents = Number(row.total_cents ?? 0);
  const paidCents = Number(row.amount_paid_cents ?? 0);
  const remainingCents = Math.max(0, totalCents - paidCents);

  const rawAmount = Math.round(Number(body.amountCents ?? 0));
  const amountCents =
    Number.isFinite(rawAmount) && rawAmount > 0 ? rawAmount : remainingCents;

  if (amountCents <= 0) {
    return NextResponse.json(
      { error: "This invoice has no remaining balance due." },
      { status: 400 }
    );
  }

  const payId = `pay_${crypto.randomUUID().slice(0, 16)}`;
  await sql`
    INSERT INTO invoice_payments (
      id, user_id, invoice_id, amount_cents, method, status, reference, note
    )
    VALUES (
      ${payId}, ${ownerId}, ${id}, ${amountCents}, ${method},
      'pending_verification', ${reference}, ${note}
    )
  `;

  await recomputeInvoicePaymentState(id, ownerId);

  const methodLabel = method === "payshap" ? "PayShap" : "SA EFT";
  const amountLabel = formatCurrency(centsToRands(amountCents), currency);

  await sql`
    INSERT INTO notifications (id, user_id, title, body, client_id)
    VALUES (
      ${`ntf_${crypto.randomUUID().slice(0, 12)}`},
      ${ownerId},
      ${`Payment reported for ${docNumber}`},
      ${`Client submitted ${methodLabel} reference: ${reference}${note ? ` (${note})` : ""}. Verify in your Payments Ledger.`},
      ${null}
    )
  `.catch(() => {});

  // Notify the business owner immediately via Resend so they can verify funds in their bank app
  let ownerEmailSent = false;
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    let ownerEmail = String(row.profile_email || row.sender_email || "").trim();
    if (!ownerEmail) {
      try {
        const clerk = await clerkClient();
        const ownerUser = await clerk.users.getUser(ownerId);
        ownerEmail =
          ownerUser.primaryEmailAddress?.emailAddress ??
          ownerUser.emailAddresses?.[0]?.emailAddress ??
          "";
      } catch {
        // Non-fatal if Clerk lookup fails
      }
    }

    if (ownerEmail) {
      const origin = req.nextUrl.origin;
      const dashboardUrl = `${origin}/dashboard/invoices`;
      const invoiceUrl = `${origin}/i/${id}`;
      const fromEmail =
        process.env.RESEND_FROM_EMAIL ||
        "RobQTech Billing <accounts@billing.robqtech.co.za>";
      const submittedAt = new Date().toLocaleString("en-ZA");

      const safeDocNumber = escapeHtml(docNumber);
      const safeAmount = escapeHtml(amountLabel);
      const safeMethod = escapeHtml(methodLabel);
      const safeReference = escapeHtml(reference);
      const safeClientName = escapeHtml(clientName || "Client");
      const safeClientEmail = clientEmail ? escapeHtml(clientEmail) : "";
      const safeNote = note ? escapeHtml(note) : "";
      const safeSubmittedAt = escapeHtml(submittedAt);
      const safeDashboardUrl = escapeHtml(dashboardUrl);
      const safeInvoiceUrl = escapeHtml(invoiceUrl);

      const hasReplyEmail =
        clientEmail.length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail);

      try {
        const emailRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
            "Idempotency-Key": `payreport-${payId}`,
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [ownerEmail],
            ...(hasReplyEmail ? { reply_to: clientEmail } : {}),
            subject: `Payment Reported: ${docNumber} — ${amountLabel} (${methodLabel})`,
            html: `
              <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
                <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                  <div style="height:6px;background:#d97706;"></div>
                  <div style="padding:24px;">
                    <p style="margin:0 0 6px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#b45309;">
                      Pending Bank Verification
                    </p>
                    <h1 style="margin:0 0 14px;font-size:20px;line-height:1.35;color:#0f172a;">
                      ${safeAmount} reported via ${safeMethod} for ${safeDocNumber}
                    </h1>
                    <div style="margin:0 0 18px;padding:12px 14px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;font-size:13px;line-height:1.5;color:#92400e;">
                      <strong>This invoice has NOT been marked Paid yet.</strong> Please confirm cleared funds in your bank app before marking it Paid. Standard SA EFT transfers can take 1&ndash;3 business days to reflect; PayShap usually clears immediately.
                    </div>
                    <table style="width:100%;border-collapse:collapse;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;color:#334155;">
                      <tbody>
                        <tr>
                          <td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;width:36%;">Invoice Number</td>
                          <td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;font-family:monospace;color:#0f172a;">${safeDocNumber}</td>
                        </tr>
                        <tr>
                          <td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Client</td>
                          <td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">${safeClientName}${safeClientEmail ? ` <span style="font-weight:400;color:#64748b;">(${safeClientEmail})</span>` : ""}</td>
                        </tr>
                        <tr>
                          <td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Payment Method</td>
                          <td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">${safeMethod}</td>
                        </tr>
                        <tr>
                          <td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Reported Amount</td>
                          <td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;font-weight:700;font-family:monospace;color:#0f172a;">${safeAmount}</td>
                        </tr>
                        <tr>
                          <td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Payment Reference</td>
                          <td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;font-family:monospace;color:#0f172a;">${safeReference}</td>
                        </tr>
                        ${
                          safeNote
                            ? `<tr>
                                <td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#64748b;">Client Note</td>
                                <td style="padding:9px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${safeNote}</td>
                              </tr>`
                            : ""
                        }
                        <tr>
                          <td style="padding:9px 14px;color:#64748b;">Submitted</td>
                          <td style="padding:9px 14px;color:#475569;">${safeSubmittedAt}</td>
                        </tr>
                      </tbody>
                    </table>
                    <div style="margin:22px 0 0;">
                      <a href="${safeDashboardUrl}" style="display:inline-block;padding:12px 20px;background:#0f172a;color:#ffffff;text-decoration:none;border-radius:8px;font-size:13px;font-weight:700;margin-right:10px;">
                        Verify in Dashboard
                      </a>
                      <a href="${safeInvoiceUrl}" style="display:inline-block;padding:11px 18px;background:#ffffff;color:#0f172a;text-decoration:none;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;font-weight:600;">
                        View Invoice
                      </a>
                    </div>
                  </div>
                  <div style="padding:12px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:11px;line-height:1.5;color:#64748b;">
                    RobQTech Billing &middot; invoice.robqtech.co.za${
                      hasReplyEmail
                        ? " &middot; Reply directly to this email to contact the client or request a Proof of Payment PDF."
                        : ""
                    }
                  </div>
                </div>
              </div>
            `,
          }),
        });
        ownerEmailSent = emailRes.ok;
        if (!emailRes.ok) {
          const errBody = await emailRes.text().catch(() => "");
          console.warn(
            "Payment report Resend email failed:",
            emailRes.status,
            errBody
          );
        }
      } catch (err) {
        console.warn("Payment report Resend email error:", err);
      }
    }
  }

  return NextResponse.json(
    {
      ok: true,
      paymentId: payId,
      status: "pending_verification",
      ownerEmailSent,
    },
    { status: 201 }
  );
}
