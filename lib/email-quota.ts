import { ensureSchema, getSql } from "@/lib/db";

export const PRO_MONTHLY_EMAIL_CAP = 300;

export interface EmailQuotaResult {
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
  usageMonth: string;
}

export function currentUtcUsageMonth(date = new Date()): string {
  return date.toISOString().slice(0, 7);
}

/**
 * Atomically consumes 1 outbound client email slot for a user in the current
 * UTC month (default fair-use cap: 300 emails/month per Pro account).
 */
export async function consumeEmailQuota(
  userId: string,
  limit = PRO_MONTHLY_EMAIL_CAP
): Promise<EmailQuotaResult> {
  await ensureSchema();
  const sql = getSql();
  const usageMonth = currentUtcUsageMonth();

  const rows = await sql`
    INSERT INTO email_usage_monthly (user_id, usage_month, sent_count, updated_at)
    VALUES (${userId}, ${usageMonth}, 1, NOW())
    ON CONFLICT (user_id, usage_month)
    DO UPDATE SET
      sent_count = email_usage_monthly.sent_count + 1,
      updated_at = NOW()
    WHERE email_usage_monthly.sent_count < ${limit}
    RETURNING sent_count
  `;

  if (rows.length > 0) {
    const used = Number(rows[0].sent_count ?? 1);
    return {
      allowed: true,
      used,
      limit,
      remaining: Math.max(0, limit - used),
      usageMonth,
    };
  }

  const cur = await sql`
    SELECT sent_count
    FROM email_usage_monthly
    WHERE user_id = ${userId} AND usage_month = ${usageMonth}
    LIMIT 1
  `;
  const used = Number(cur[0]?.sent_count ?? limit);

  return {
    allowed: false,
    used,
    limit,
    remaining: 0,
    usageMonth,
  };
}

/**
 * Refunds 1 consumed email slot when Resend fails to deliver so users never
 * lose quota on transient provider errors.
 */
export async function refundEmailQuota(userId: string): Promise<void> {
  try {
    await ensureSchema();
    const sql = getSql();
    const usageMonth = currentUtcUsageMonth();
    await sql`
      UPDATE email_usage_monthly
      SET sent_count = GREATEST(0, sent_count - 1),
          updated_at = NOW()
      WHERE user_id = ${userId} AND usage_month = ${usageMonth}
    `;
  } catch {
    // Non-fatal
  }
}
