import { connection, NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { authenticateApiRequest } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  await connection();
  const userId = await authenticateApiRequest(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureSchema();
  const sql = getSql();

  const clientRows = await sql`
    SELECT id, name, email, phone, address, vat_number, created_at
    FROM clients
    WHERE user_id = ${userId}
    ORDER BY name ASC
  `;

  const invoiceRows = await sql`
    SELECT client_name, client_email, status, total_cents
    FROM invoices
    WHERE user_id = ${userId} AND document_type <> 'QUOTE'
  `;

  const summaryByClient = new Map<
    string,
    { pending: number; overdue: number; paid: number }
  >();

  for (const inv of invoiceRows) {
    const key = String(inv.client_name ?? "").trim().toLowerCase();
    if (!key) continue;
    const entry = summaryByClient.get(key) ?? {
      pending: 0,
      overdue: 0,
      paid: 0,
    };
    const amount = Number(inv.total_cents ?? 0) / 100;
    if (inv.status === "SENT") entry.pending += amount;
    else if (inv.status === "OVERDUE") entry.overdue += amount;
    else if (inv.status === "PAID") entry.paid += amount;
    summaryByClient.set(key, entry);
  }

  const clients = clientRows.map((c) => {
    const key = String(c.name ?? "").trim().toLowerCase();
    const stats = summaryByClient.get(key) ?? {
      pending: 0,
      overdue: 0,
      paid: 0,
    };
    return {
      id: String(c.id),
      name: String(c.name),
      email: String(c.email ?? ""),
      phone: String(c.phone ?? ""),
      address: String(c.address ?? ""),
      vatNumber: String(c.vat_number ?? ""),
      totals: stats,
      createdAt: String(c.created_at),
    };
  });

  return NextResponse.json({ clients }, { status: 200 });
}
