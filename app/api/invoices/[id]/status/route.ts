import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { DocumentStatus, Invoice } from "@/types/invoice";

const VALID_STATUSES: DocumentStatus[] = [
  "DRAFT",
  "SENT",
  "APPROVED",
  "DEPOSIT_DUE",
  "PENDING_VERIFICATION",
  "PARTIALLY_PAID",
  "PAID",
  "OVERDUE",
  "CREDITED",
];

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = (await req.json()) as {
      status?: DocumentStatus;
      autoRemind?: boolean;
    };

    await ensureSchema();
    const sql = getSql();

    const rows = await sql`
      SELECT payload_json, status, auto_remind
      FROM invoices
      WHERE id = ${id} AND user_id = ${userId}
      LIMIT 1
    `;

    if (rows.length === 0) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const nextStatus =
      body.status && VALID_STATUSES.includes(body.status)
        ? body.status
        : (rows[0].status as DocumentStatus);
    const nextAutoRemind =
      typeof body.autoRemind === "boolean"
        ? body.autoRemind
        : Boolean(rows[0].auto_remind);

    const updatedPayload: Invoice = {
      ...(rows[0].payload_json as Invoice),
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };

    await sql`
      UPDATE invoices
      SET
        status = ${nextStatus},
        auto_remind = ${nextAutoRemind},
        paid_at = CASE WHEN ${nextStatus} = 'PAID' THEN COALESCE(paid_at, NOW()) ELSE NULL END,
        payload_json = ${JSON.stringify(updatedPayload)}::jsonb,
        updated_at = NOW()
      WHERE id = ${id} AND user_id = ${userId}
    `;

    return NextResponse.json(
      { ok: true, status: nextStatus, autoRemind: nextAutoRemind },
      { status: 200 }
    );
  } catch (err) {
    console.error("PATCH /api/invoices/[id]/status error:", err);
    return NextResponse.json(
      { error: "Failed to update status" },
      { status: 500 }
    );
  }
}
