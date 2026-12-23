import { ensureSchema, getSql } from "@/lib/db";
import { centsToRands } from "@/lib/invoice-utils";
import { DocumentStatus, Invoice } from "@/types/invoice";

export interface RecomputedPaymentState {
  status: DocumentStatus;
  totalCents: number;
  clearedCents: number;
  pendingCents: number;
  balanceCents: number;
}

/**
 * Recomputes an invoice's paid amount and lifecycle status strictly from
 * cleared entries in invoice_payments (pending_verification never marks PAID).
 */
export async function recomputeInvoicePaymentState(
  invoiceId: string,
  userId: string
): Promise<RecomputedPaymentState | null> {
  await ensureSchema();
  const sql = getSql();

  const [invRows, aggRows] = await Promise.all([
    sql`
      SELECT id, user_id, status, total_cents, payload_json
      FROM invoices
      WHERE id = ${invoiceId} AND user_id = ${userId}
      LIMIT 1
    `,
    sql`
      SELECT
        COALESCE(SUM(CASE WHEN status = 'cleared' THEN amount_cents ELSE 0 END), 0) AS cleared_cents,
        COALESCE(SUM(CASE WHEN status = 'pending_verification' THEN amount_cents ELSE 0 END), 0) AS pending_cents
      FROM invoice_payments
      WHERE invoice_id = ${invoiceId} AND user_id = ${userId}
    `,
  ]);

  if (invRows.length === 0) return null;

  const currentStatus = String(invRows[0].status) as DocumentStatus;
  const totalCents = Math.max(0, Number(invRows[0].total_cents ?? 0));
  const clearedCents = Math.max(0, Number(aggRows[0]?.cleared_cents ?? 0));
  const pendingCents = Math.max(0, Number(aggRows[0]?.pending_cents ?? 0));
  const balanceCents = Math.max(0, totalCents - clearedCents);

  let nextStatus: DocumentStatus = currentStatus;
  if (currentStatus === "CREDITED") {
    nextStatus = "CREDITED";
  } else if (totalCents > 0 && clearedCents >= totalCents) {
    nextStatus = "PAID";
  } else if (clearedCents > 0) {
    nextStatus = "PARTIALLY_PAID";
  } else if (pendingCents > 0) {
    nextStatus = "PENDING_VERIFICATION";
  } else if (
    currentStatus === "PAID" ||
    currentStatus === "PARTIALLY_PAID" ||
    currentStatus === "PENDING_VERIFICATION"
  ) {
    nextStatus = "SENT";
  }

  const payload = invRows[0].payload_json as Invoice;
  const updatedPayload: Invoice = {
    ...payload,
    status: nextStatus,
    amountPaid: centsToRands(clearedCents),
    updatedAt: new Date().toISOString(),
  };

  await sql`
    UPDATE invoices
    SET
      status = ${nextStatus},
      amount_paid_cents = ${clearedCents},
      paid_at = CASE WHEN ${nextStatus} = 'PAID' THEN COALESCE(paid_at, NOW()) ELSE NULL END,
      payload_json = ${JSON.stringify(updatedPayload)}::jsonb,
      updated_at = NOW()
    WHERE id = ${invoiceId} AND user_id = ${userId}
  `;

  if (nextStatus === "PAID") {
    await sql`
      UPDATE payment_schedules
      SET status = 'paid'
      WHERE invoice_id = ${invoiceId} AND user_id = ${userId}
    `.catch(() => {});
  }

  return {
    status: nextStatus,
    totalCents,
    clearedCents,
    pendingCents,
    balanceCents,
  };
}
