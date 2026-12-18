import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { getUserEntitlements } from "@/lib/entitlements";
import { cancelPayFastSubscription, isPayFastConfigured } from "@/lib/payfast";

/**
 * Cancel Anytime endpoint: sets the user's subscription or trial to canceled
 * in Postgres and clears any manual Clerk publicMetadata.plan override.
 */
export async function POST() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureSchema();
  const sql = getSql();

  const existing = await sql`
    SELECT gateway_subscription_code
    FROM subscriptions
    WHERE user_id = ${userId}
    LIMIT 1
  `;
  const payfastToken = existing[0]?.gateway_subscription_code
    ? String(existing[0].gateway_subscription_code)
    : null;

  if (payfastToken && isPayFastConfigured()) {
    try {
      const pfRes = await cancelPayFastSubscription(payfastToken);
      if (!pfRes.ok) {
        console.warn("PayFast cancel API returned status:", pfRes.status);
      }
    } catch (err) {
      console.warn("PayFast cancel API error:", err);
    }
  }

  await sql`
    INSERT INTO subscriptions (user_id, plan, status, updated_at)
    VALUES (${userId}, 'FREE', 'canceled', NOW())
    ON CONFLICT (user_id)
    DO UPDATE SET status = 'canceled', updated_at = NOW()
  `;

  try {
    const client = await clerkClient();
    await client.users.updateUserMetadata(userId, {
      publicMetadata: { plan: null },
    });
  } catch {
    // Non-fatal if Clerk metadata update fails; Postgres status='canceled' still takes precedence
  }

  const entitlements = await getUserEntitlements(userId);
  return NextResponse.json({ ok: true, entitlements }, { status: 200 });
}
