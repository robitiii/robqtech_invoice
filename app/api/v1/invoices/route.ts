import { connection, NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { authenticateApiRequest } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  await connection();
  const userId = await authenticateApiRequest(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawStatus = req.nextUrl.searchParams.get("status")?.toUpperCase();
  const mappedStatus = rawStatus === "PENDING" ? "SENT" : rawStatus;

  await ensureSchema();
  const sql = getSql();
  const origin = req.nextUrl.origin;

  const rows = mappedStatus
    ? await sql`
        SELECT id, document_number, document_type, status, client_name, client_email,
               currency, total_cents, due_date, reminder_count, last_reminded_at,
               auto_remind, sent_at, paid_at, updated_at,
               approved_at, approved_by, converted_invoice_id
        FROM invoices
        WHERE user_id = ${userId} AND status = ${mappedStatus}
        ORDER BY updated_at DESC
        LIMIT 200
      `
    : await sql`
        SELECT id, document_number, document_type, status, client_name, client_email,
               currency, total_cents, due_date, reminder_count, last_reminded_at,
               auto_remind, sent_at, paid_at, updated_at,
               approved_at, approved_by, converted_invoice_id
        FROM invoices
        WHERE user_id = ${userId}
        ORDER BY updated_at DESC
        LIMIT 200
      `;

  const invoices = rows.map((r) => ({
    id: String(r.id),
    documentNumber: String(r.document_number),
    documentType: String(r.document_type),
    status: String(r.status),
    clientName: String(r.client_name ?? ""),
    clientEmail: String(r.client_email ?? ""),
    currency: String(r.currency ?? "ZAR"),
    total: Number(r.total_cents ?? 0) / 100,
    dueDate: r.due_date ? String(r.due_date).slice(0, 10) : null,
    reminderCount: Number(r.reminder_count ?? 0),
    lastRemindedAt: r.last_reminded_at ? String(r.last_reminded_at) : null,
    autoRemind: Boolean(r.auto_remind),
    hostedUrl: `${origin}/i/${String(r.id)}`,
    sentAt: r.sent_at ? String(r.sent_at) : null,
    paidAt: r.paid_at ? String(r.paid_at) : null,
    updatedAt: String(r.updated_at),
    approvedAt: r.approved_at ? String(r.approved_at) : null,
    approvedBy: r.approved_by ? String(r.approved_by) : null,
    convertedInvoiceId: r.converted_invoice_id
      ? String(r.converted_invoice_id)
      : null,
  }));

  return NextResponse.json({ invoices }, { status: 200 });
}
