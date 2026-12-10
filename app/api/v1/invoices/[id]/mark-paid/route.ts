import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { authenticateApiRequest } from "@/lib/api-auth";
import { Invoice } from "@/types/invoice";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await authenticateApiRequest(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  await ensureSchema();
  const sql = getSql();

  const rows = await sql`
    SELECT payload_json
    FROM invoices
    WHERE id = ${id} AND user_id = ${userId}
    LIMIT 1
  `;

  if (rows.length === 0) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const updatedPayload: Invoice = {
    ...(rows[0].payload_json as Invoice),
    status: "PAID",
    updatedAt: new Date().toISOString(),
  };

  await sql`
    UPDATE invoices
    SET
      status = 'PAID',
      paid_at = COALESCE(paid_at, NOW()),
      payload_json = ${JSON.stringify(updatedPayload)}::jsonb,
      updated_at = NOW()
    WHERE id = ${id} AND user_id = ${userId}
  `;

  return NextResponse.json({ ok: true, id, status: "PAID" }, { status: 200 });
}
