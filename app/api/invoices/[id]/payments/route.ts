import { auth } from "@clerk/nextjs/server";
import { connection, NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { recomputeInvoicePaymentState } from "@/lib/payment-ledger";
import {
  InvoicePaymentRecord,
  PaymentMethod,
  PaymentRecordStatus,
} from "@/types/invoice";

const VALID_METHODS: PaymentMethod[] = ["payfast", "eft", "payshap", "cash"];

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await connection();
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  await ensureSchema();
  const sql = getSql();

  const [invRows, payRows] = await Promise.all([
    sql`
      SELECT id, document_number, currency, total_cents, status, amount_paid_cents
      FROM invoices
      WHERE id = ${id} AND user_id = ${userId}
      LIMIT 1
    `,
    sql`
      SELECT id, invoice_id, amount_cents, method, status, reference, note, paid_at, verified_at, created_at
      FROM invoice_payments
      WHERE invoice_id = ${id} AND user_id = ${userId}
      ORDER BY created_at DESC
    `,
  ]);

  if (invRows.length === 0) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const payments: InvoicePaymentRecord[] = payRows.map((p) => ({
    id: String(p.id),
    invoiceId: String(p.invoice_id),
    amountCents: Number(p.amount_cents ?? 0),
    method: String(p.method) as PaymentMethod,
    status: String(p.status) as PaymentRecordStatus,
    reference: String(p.reference ?? ""),
    note: String(p.note ?? ""),
    paidAt: p.paid_at ? String(p.paid_at) : null,
    verifiedAt: p.verified_at ? String(p.verified_at) : null,
    createdAt: String(p.created_at),
  }));

  const totalCents = Number(invRows[0].total_cents ?? 0);
  const clearedCents = payments
    .filter((p) => p.status === "cleared")
    .reduce((sum, p) => sum + p.amountCents, 0);
  const pendingCents = payments
    .filter((p) => p.status === "pending_verification")
    .reduce((sum, p) => sum + p.amountCents, 0);

  return NextResponse.json(
    {
      invoiceId: id,
      documentNumber: String(invRows[0].document_number),
      currency: String(invRows[0].currency ?? "ZAR"),
      status: String(invRows[0].status),
      summary: {
        totalCents,
        clearedCents,
        pendingCents,
        balanceCents: Math.max(0, totalCents - clearedCents),
      },
      payments,
    },
    { status: 200 }
  );
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    amountCents?: number;
    method?: string;
    reference?: string;
    note?: string;
    markCleared?: boolean;
  };

  const amountCents = Math.round(Number(body.amountCents ?? 0));
  if (!Number.isFinite(amountCents) || amountCents <= 0) {
    return NextResponse.json(
      { error: "Amount must be greater than zero cents." },
      { status: 400 }
    );
  }

  const method = (body.method ?? "eft").toLowerCase() as PaymentMethod;
  if (!VALID_METHODS.includes(method)) {
    return NextResponse.json({ error: "Invalid payment method" }, { status: 400 });
  }

  const reference = (body.reference ?? "").trim().slice(0, 120);
  const note = (body.note ?? "").trim().slice(0, 300);

  // Manual EFT/PayShap start as pending_verification unless owner explicitly checks verify
  const status: PaymentRecordStatus =
    method === "cash" && body.markCleared !== false
      ? "cleared"
      : body.markCleared === true
        ? "cleared"
        : "pending_verification";

  await ensureSchema();
  const sql = getSql();

  const invRows = await sql`
    SELECT id FROM invoices WHERE id = ${id} AND user_id = ${userId} LIMIT 1
  `;
  if (invRows.length === 0) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const payId = `pay_${crypto.randomUUID().slice(0, 16)}`;
  const nowIso = new Date().toISOString();

  await sql`
    INSERT INTO invoice_payments (
      id, user_id, invoice_id, amount_cents, method, status, reference, note, paid_at, verified_at
    )
    VALUES (
      ${payId}, ${userId}, ${id}, ${amountCents}, ${method}, ${status},
      ${reference}, ${note},
      ${status === "cleared" ? nowIso : null}::timestamptz,
      ${status === "cleared" ? nowIso : null}::timestamptz
    )
  `;

  const state = await recomputeInvoicePaymentState(id, userId);

  return NextResponse.json(
    { ok: true, paymentId: payId, status, state },
    { status: 201 }
  );
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    paymentId?: string;
    action?: "cleared" | "rejected";
    note?: string;
  };

  if (!body.paymentId || (body.action !== "cleared" && body.action !== "rejected")) {
    return NextResponse.json(
      { error: "paymentId and action ('cleared' | 'rejected') are required." },
      { status: 400 }
    );
  }

  await ensureSchema();
  const sql = getSql();

  const updated = await sql`
    UPDATE invoice_payments
    SET
      status = ${body.action},
      note = COALESCE(NULLIF(${(body.note ?? "").trim().slice(0, 300)}, ''), note),
      paid_at = CASE WHEN ${body.action} = 'cleared' THEN COALESCE(paid_at, NOW()) ELSE paid_at END,
      verified_at = NOW()
    WHERE id = ${body.paymentId} AND invoice_id = ${id} AND user_id = ${userId}
    RETURNING id
  `;

  if (updated.length === 0) {
    return NextResponse.json(
      { error: "Payment record not found" },
      { status: 404 }
    );
  }

  const state = await recomputeInvoicePaymentState(id, userId);
  return NextResponse.json({ ok: true, state }, { status: 200 });
}
