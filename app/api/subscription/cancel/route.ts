import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { getUserEntitlements } from "@/lib/entitlements";

/**
 * Cancel Anytime endpoint: sets the user's subscription or trial to canceled.
 */
export async function POST() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureSchema();
  const sql = getSql();

  await sql`
    UPDATE subscriptions
    SET status = 'canceled', updated_at = NOW()
    WHERE user_id = ${userId}
  `;

  const entitlements = await getUserEntitlements(userId);
  return NextResponse.json({ ok: true, entitlements }, { status: 200 });
}
