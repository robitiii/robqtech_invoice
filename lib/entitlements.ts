import { currentUser } from "@clerk/nextjs/server";
import { ensureSchema, getSql } from "./db";
import { UserEntitlements, UserPlan } from "@/types/invoice";

export const MAX_FREE_SAVED_INVOICES = 5;

export function buildEntitlements(
  userId: string | null,
  plan: UserPlan,
  savedInvoiceCount: number
): UserEntitlements {
  const isStandardOrPro = plan === "STANDARD" || plan === "PRO";
  const isPro = plan === "PRO";

  return {
    authenticated: Boolean(userId),
    userId,
    plan,
    savedInvoiceCount,
    maxFreeInvoices: MAX_FREE_SAVED_INVOICES,
    canRemoveBranding: isStandardOrPro,
    canUseClientDirectory: isStandardOrPro,
    canSendToClient: isPro,
    canEmbedPayNow: isPro,
  };
}

export async function getUserEntitlements(
  userId: string | null
): Promise<UserEntitlements> {
  if (!userId) {
    return buildEntitlements(null, "FREE", 0);
  }

  await ensureSchema();
  const sql = getSql();

  const subRows = await sql`
    SELECT plan, status
    FROM subscriptions
    WHERE user_id = ${userId}
    LIMIT 1
  `;

  let plan: UserPlan = "FREE";
  if (subRows.length > 0 && subRows[0].status === "active") {
    const rawPlan = String(subRows[0].plan).toUpperCase();
    if (rawPlan === "STANDARD" || rawPlan === "PRO") {
      plan = rawPlan;
    }
  }

  // Allow admin override via Clerk Dashboard -> User -> Public Metadata: {"plan": "PRO"}
  if (plan === "FREE") {
    try {
      const user = await currentUser();
      const metaPlan = String(
        (user?.publicMetadata as Record<string, unknown> | undefined)?.plan ??
          ""
      ).toUpperCase();
      if (metaPlan === "STANDARD" || metaPlan === "PRO") {
        plan = metaPlan;
      }
    } catch {
      // Non-fatal if called outside request context
    }
  }

  const countRows = await sql`
    SELECT COUNT(*)::int AS total
    FROM invoices
    WHERE user_id = ${userId}
  `;
  const savedInvoiceCount = Number(countRows[0]?.total ?? 0);

  return buildEntitlements(userId, plan, savedInvoiceCount);
}
