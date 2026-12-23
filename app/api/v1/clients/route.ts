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
    SELECT
      c.id,
      c.name,
      c.email,
      c.phone,
      c.address,
      c.vat_number,
      c.created_at,
      COALESCE(agg.pending_cents, 0) AS pending_cents,
      COALESCE(agg.overdue_cents, 0) AS overdue_cents,
      COALESCE(agg.paid_cents, 0) AS paid_cents
    FROM clients c
    LEFT JOIN (
      SELECT
        LOWER(TRIM(client_name)) AS client_key,
        SUM(CASE WHEN status = 'SENT' THEN total_cents ELSE 0 END) AS pending_cents,
        SUM(CASE WHEN status = 'OVERDUE' THEN total_cents ELSE 0 END) AS overdue_cents,
        SUM(CASE WHEN status = 'PAID' THEN total_cents ELSE 0 END) AS paid_cents
      FROM invoices
      WHERE user_id = ${userId}
        AND document_type <> 'QUOTE'
        AND TRIM(client_name) <> ''
      GROUP BY LOWER(TRIM(client_name))
    ) agg ON agg.client_key = LOWER(TRIM(c.name))
    WHERE c.user_id = ${userId}
    ORDER BY c.name ASC
  `;

  const clients = clientRows.map((c) => ({
    id: String(c.id),
    name: String(c.name),
    email: String(c.email ?? ""),
    phone: String(c.phone ?? ""),
    address: String(c.address ?? ""),
    vatNumber: String(c.vat_number ?? ""),
    totals: {
      pending: Number(c.pending_cents ?? 0) / 100,
      overdue: Number(c.overdue_cents ?? 0) / 100,
      paid: Number(c.paid_cents ?? 0) / 100,
    },
    createdAt: String(c.created_at),
  }));

  return NextResponse.json({ clients }, { status: 200 });
}
