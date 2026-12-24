import { connection, NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { consumeEmailQuota, refundEmailQuota } from "@/lib/email-quota";
import { sendInvoiceReminderEmail } from "@/lib/reminder-email";
import { sendPreBillingReminderEmail } from "@/lib/subscription-email";
import { Invoice } from "@/types/invoice";

/**
 * Daily automated overdue & follow-up cron (triggered via vercel.json).
 * 1. Marks past-due SENT invoices (non-QUOTE) as OVERDUE.
 * 2. Sends up to 3 Resend follow-up reminders (3+ days apart) for Pro accounts.
 */
export async function GET(req: NextRequest) {
  await connection();

  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get("authorization");
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureSchema();
  const sql = getSql();

  // 1. Flip all past-due SENT invoices (not quotes) to OVERDUE
  const flipped = await sql`
    UPDATE invoices
    SET
      status = 'OVERDUE',
      payload_json = jsonb_set(payload_json, '{status}', '"OVERDUE"'),
      updated_at = NOW()
    WHERE document_type <> 'QUOTE'
      AND status = 'SENT'
      AND due_date IS NOT NULL
      AND due_date < CURRENT_DATE
    RETURNING id
  `;

  // 2. Find OVERDUE invoices for active or trialing PRO subscribers eligible for a reminder
  const candidates = await sql`
    SELECT i.id, i.user_id, i.payload_json, i.reminder_count
    FROM invoices i
    INNER JOIN subscriptions s
      ON s.user_id = i.user_id
      AND s.plan = 'PRO'
      AND (
        s.status = 'active'
        OR (s.status = 'trialing' AND s.current_period_end > NOW())
      )
    WHERE i.document_type <> 'QUOTE'
      AND i.status = 'OVERDUE'
      AND i.auto_remind = TRUE
      AND i.client_email <> ''
      AND i.reminder_count < 3
      AND (
        i.last_reminded_at IS NULL
        OR i.last_reminded_at < NOW() - INTERVAL '3 days'
      )
    LIMIT 50
  `;

  let remindersSent = 0;
  const origin = req.nextUrl.origin;

  for (const row of candidates) {
    const rowUserId = String(row.user_id);
    const quota = await consumeEmailQuota(rowUserId);
    if (!quota.allowed) {
      continue;
    }

    const invoice = row.payload_json as Invoice;
    const nextCount = Number(row.reminder_count ?? 0) + 1;

    const result = await sendInvoiceReminderEmail({
      invoice,
      origin,
      reminderNumber: nextCount,
    });

    if (!result.ok) {
      await refundEmailQuota(rowUserId);
    }

    if (result.ok) {
      remindersSent += 1;
      await sql`
        UPDATE invoices
        SET
          reminder_count = ${nextCount},
          last_reminded_at = NOW(),
          updated_at = NOW()
        WHERE id = ${String(row.id)}
      `;

      const notifId = `ntf_${crypto.randomUUID().slice(0, 12)}`;
      await sql`
        INSERT INTO notifications (id, user_id, title, body, read)
        VALUES (
          ${notifId},
          ${String(row.user_id)},
          ${`Auto-reminder #${nextCount} sent: ${invoice.documentNumber}`},
          ${`Sent overdue follow-up to ${invoice.client.name || invoice.client.email}`},
          FALSE
        )
      `;
    }
  }

  // 3. Send advance reminder before trial ends (within next 48 hours)
  const expiringTrials = await sql`
    SELECT user_id, user_email, current_period_end
    FROM subscriptions
    WHERE status = 'trialing'
      AND trial_reminded_at IS NULL
      AND user_email IS NOT NULL
      AND current_period_end > NOW()
      AND current_period_end <= NOW() + INTERVAL '48 hours'
    LIMIT 50
  `;

  let trialRemindersSent = 0;
  for (const sub of expiringTrials) {
    const ok = await sendPreBillingReminderEmail({
      toEmail: String(sub.user_email),
      endDateIso: new Date(String(sub.current_period_end)).toISOString(),
      origin,
    });
    if (ok) {
      trialRemindersSent += 1;
      await sql`
        UPDATE subscriptions
        SET trial_reminded_at = NOW()
        WHERE user_id = ${String(sub.user_id)}
      `;
    }
  }

  return NextResponse.json(
    {
      ok: true,
      markedOverdue: flipped.length,
      remindersSent,
      trialRemindersSent,
    },
    { status: 200 }
  );
}
