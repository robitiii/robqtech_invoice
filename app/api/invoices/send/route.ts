import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { getUserEntitlements } from "@/lib/entitlements";
import {
  calculateInvoiceTotals,
  formatCurrency,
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

    await sql`
      INSERT INTO invoices (
        id, user_id, document_number, document_type, status,
        client_name, client_email, currency, total_cents,
        payload_json, payment_link_url, sent_at, updated_at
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
        sent_at = NOW(),
        updated_at = NOW()
    `;

    const origin = req.nextUrl.origin;
    const shareUrl = `${origin}/i/${invoiceId}`;

    // Optional Resend email delivery when RESEND_API_KEY is configured
    let emailSent = false;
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
      const emailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from:
            process.env.RESEND_FROM_EMAIL ||
            "RobQTech Billing <billing@robqtech.co.za>",
          to: [sentInvoice.client.email],
          subject: `${heading} ${sentInvoice.documentNumber} from ${sentInvoice.sender.name || "RobQTech Billing"} — ${amountDue} Due`,
          html: `
            <p>Hi ${sentInvoice.client.name || "there"},</p>
            <p><strong>${sentInvoice.sender.name || "Your supplier"}</strong> sent you ${heading} <strong>#${sentInvoice.documentNumber}</strong> with a balance due of <strong>${amountDue}</strong>.</p>
            <p><a href="${shareUrl}" style="display:inline-block;padding:12px 20px;background:#0284c7;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;">View &amp; Pay Invoice</a></p>
            ${
              sentInvoice.payNowEnabled && sentInvoice.payNowUrl
                ? `<p>Direct Payment Link: <a href="${sentInvoice.payNowUrl}">${sentInvoice.payNowUrl}</a></p>`
                : ""
            }
            <p style="color:#64748b;font-size:12px;">Sent via RobQTech Billing &bull; robqtech.co.za</p>
          `,
        }),
      });
      emailSent = emailRes.ok;
    }

    return NextResponse.json(
      {
        ok: true,
        invoice: sentInvoice,
        shareUrl,
        emailSent,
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
