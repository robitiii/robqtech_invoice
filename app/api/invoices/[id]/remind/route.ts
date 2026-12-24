import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { consumeEmailQuota, refundEmailQuota } from "@/lib/email-quota";
import { getUserEntitlements } from "@/lib/entitlements";
import { sendInvoiceReminderEmail } from "@/lib/reminder-email";
import { Invoice } from "@/types/invoice";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const entitlements = await getUserEntitlements(userId);
  if (!entitlements.canSendToClient) {
    return NextResponse.json(
      {
        code: "PRO_REQUIRED",
        error: "Follow-up reminder emails require the Pro plan.",
      },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  await ensureSchema();
  const sql = getSql();

  const rows = await sql`
    SELECT payload_json, reminder_count
    FROM invoices
    WHERE id = ${id} AND user_id = ${userId}
    LIMIT 1
  `;

  if (rows.length === 0) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const invoice = rows[0].payload_json as Invoice;
  const nextCount = Number(rows[0].reminder_count ?? 0) + 1;

  const quota = await consumeEmailQuota(userId);
  if (!quota.allowed) {
    return NextResponse.json(
      {
        code: "EMAIL_QUOTA_EXCEEDED",
        error: `Monthly email fair-use limit reached (${quota.limit}/month). Use WhatsApp sharing or wait until next month.`,
      },
      { status: 429 }
    );
  }

  const sent = await sendInvoiceReminderEmail({
    invoice,
    origin: req.nextUrl.origin,
    reminderNumber: nextCount,
  });

  if (!sent.ok) {
    await refundEmailQuota(userId);
    return NextResponse.json(
      { error: sent.error ?? "Failed to send reminder email" },
      { status: 400 }
    );
  }

  await sql`
    UPDATE invoices
    SET
      reminder_count = ${nextCount},
      last_reminded_at = NOW(),
      updated_at = NOW()
    WHERE id = ${id} AND user_id = ${userId}
  `;

  return NextResponse.json(
    { ok: true, reminderCount: nextCount },
    { status: 200 }
  );
}
