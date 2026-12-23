import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { recomputeInvoicePaymentState } from "@/lib/payment-ledger";
import { checkRateLimit, getClientIp } from "@/lib/security";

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
    SELECT id, user_id, document_number, total_cents, amount_paid_cents, status
    FROM invoices
    WHERE id = ${id}
    LIMIT 1
  `;

  if (rows.length === 0) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const row = rows[0];
  const ownerId = String(row.user_id);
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

  await sql`
    INSERT INTO notifications (id, user_id, title, body, client_id)
    VALUES (
      ${`ntf_${crypto.randomUUID().slice(0, 12)}`},
      ${ownerId},
      ${`Payment reported for ${String(row.document_number)}`},
      ${`Client submitted ${method.toUpperCase()} reference: ${reference}. Verify in your Payments Ledger.`},
      ${null}
    )
  `.catch(() => {});

  return NextResponse.json(
    {
      ok: true,
      paymentId: payId,
      status: "pending_verification",
    },
    { status: 201 }
  );
}
