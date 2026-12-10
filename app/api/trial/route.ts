import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { getUserEntitlements } from "@/lib/entitlements";

/**
 * Starts a one-time 7-day free Pro trial for a signed-in user.
 */
export async function POST() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Please sign in first to start your 7-day free trial." },
      { status: 401 }
    );
  }

  await ensureSchema();
  const sql = getSql();

  const existing = await sql`
    SELECT user_id, status FROM subscriptions WHERE user_id = ${userId} LIMIT 1
  `;

  if (existing.length > 0) {
    return NextResponse.json(
      {
        code: "TRIAL_ALREADY_USED",
        error: "Your account has already used its 7-day free trial.",
      },
      { status: 403 }
    );
  }

  await sql`
    INSERT INTO subscriptions (user_id, plan, status, current_period_end, updated_at)
    VALUES (${userId}, 'PRO', 'trialing', NOW() + INTERVAL '7 days', NOW())
  `;

  const entitlements = await getUserEntitlements(userId);
  return NextResponse.json({ ok: true, entitlements }, { status: 200 });
}
