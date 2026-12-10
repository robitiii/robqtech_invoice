import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { getUserEntitlements } from "@/lib/entitlements";
import { sendSubscriptionWelcomeEmail } from "@/lib/subscription-email";

/**
 * Starts a one-time 7-day free Pro trial for a signed-in user
 * and emails them the exact end date + advance reminder & cancel-anytime notice.
 */
export async function POST(req: NextRequest) {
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

  const user = await currentUser();
  const userEmail = user?.emailAddresses?.[0]?.emailAddress ?? null;
  const endDate = new Date(Date.now() + 7 * 86400000).toISOString();

  await sql`
    INSERT INTO subscriptions (user_id, user_email, plan, status, current_period_end, updated_at)
    VALUES (${userId}, ${userEmail}, 'PRO', 'trialing', ${endDate}::timestamptz, NOW())
  `;

  if (userEmail) {
    await sendSubscriptionWelcomeEmail({
      toEmail: userEmail,
      planLabel: "Pro (7-Day Free Trial)",
      endDateIso: endDate,
      isTrial: true,
      origin: req.nextUrl.origin,
    });
  }

  const entitlements = await getUserEntitlements(userId);
  return NextResponse.json({ ok: true, entitlements }, { status: 200 });
}
