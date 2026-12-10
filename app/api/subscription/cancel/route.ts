import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { getUserEntitlements } from "@/lib/entitlements";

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
