import { currentUser } from "@clerk/nextjs/server";
import { ensureSchema, getSql } from "./db";
import { UserEntitlements, UserPlan } from "@/types/invoice";

export const MAX_FREE_SAVED_INVOICES = 5;
export const ADMIN_EMAIL = "robqtech@gmail.com";

export function isAdminEmail(email: string | null | undefined): boolean {
  return (email ?? "").trim().toLowerCase() === ADMIN_EMAIL;
}

export function buildEntitlements(
  userId: string | null,
  plan: UserPlan,
  savedInvoiceCount: number,
  trial?: {
    isTrialing: boolean;
    trialEndsAt: string | null;
    trialDaysLeft: number;
    hasUsedTrial: boolean;
    subscriptionStatus?: "active" | "trialing" | "canceled" | "expired" | "none";
    currentPeriodEnd?: string | null;
    isAdmin?: boolean;
  }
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
    isTrialing: trial?.isTrialing ?? false,
    trialEndsAt: trial?.trialEndsAt ?? null,
    trialDaysLeft: trial?.trialDaysLeft ?? 0,
    hasUsedTrial: trial?.hasUsedTrial ?? false,
    subscriptionStatus: trial?.subscriptionStatus ?? "none",
    currentPeriodEnd: trial?.currentPeriodEnd ?? null,
    isAdmin: trial?.isAdmin ?? false,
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

  const countRows = await sql`
    SELECT COUNT(*)::int AS total
    FROM invoices
    WHERE user_id = ${userId}
  `;
  const savedInvoiceCount = Number(countRows[0]?.total ?? 0);

  let isAdmin = false;
  let clerkUser: Awaited<ReturnType<typeof currentUser>> = null;
  try {
    clerkUser = await currentUser();
    const userEmail =
      clerkUser?.primaryEmailAddress?.emailAddress ??
      clerkUser?.emailAddresses?.[0]?.emailAddress ??
      "";
    isAdmin = isAdminEmail(userEmail);
  } catch {
    // Non-fatal if called outside request context
  }

  // Platform Owner / Admin always has unlimited Pro access without a subscription or trial
  if (isAdmin) {
    return buildEntitlements(userId, "PRO", savedInvoiceCount, {
      isTrialing: false,
      trialEndsAt: null,
      trialDaysLeft: 0,
      hasUsedTrial: false,
      subscriptionStatus: "active",
      currentPeriodEnd: null,
      isAdmin: true,
    });
  }

  const subRows = await sql`
    SELECT plan, status, current_period_end
    FROM subscriptions
    WHERE user_id = ${userId}
    LIMIT 1
  `;

  let plan: UserPlan = "FREE";
  let isTrialing = false;
  let trialEndsAt: string | null = null;
  let trialDaysLeft = 0;
  const hasUsedTrial = subRows.length > 0;
  let subscriptionStatus:
    | "active"
    | "trialing"
    | "canceled"
    | "expired"
    | "none" = "none";
  let currentPeriodEnd: string | null = null;

  if (subRows.length > 0) {
    const row = subRows[0];
    const rawPlan = String(row.plan).toUpperCase();
    const status = String(row.status);
    if (
      status === "active" ||
      status === "trialing" ||
      status === "canceled" ||
      status === "expired"
    ) {
      subscriptionStatus = status;
    }

    if (row.current_period_end) {
      currentPeriodEnd = new Date(String(row.current_period_end)).toISOString();
    }

    if (status === "active") {
      if (row.current_period_end) {
        const endMs = new Date(String(row.current_period_end)).getTime();
        if (endMs > Date.now() && (rawPlan === "STANDARD" || rawPlan === "PRO")) {
          plan = rawPlan;
        } else {
          subscriptionStatus = "expired";
        }
      } else if (rawPlan === "STANDARD" || rawPlan === "PRO") {
        plan = rawPlan;
      }
    } else if (status === "trialing" && row.current_period_end) {
      const endMs = new Date(String(row.current_period_end)).getTime();
      const nowMs = Date.now();
      if (endMs > nowMs && (rawPlan === "STANDARD" || rawPlan === "PRO")) {
        plan = rawPlan;
        isTrialing = true;
        trialEndsAt = new Date(endMs).toISOString();
        trialDaysLeft = Math.max(1, Math.ceil((endMs - nowMs) / 86400000));
      } else {
        subscriptionStatus = "expired";
      }
    }
  }

  // Allow admin override via Clerk Dashboard -> User -> Public Metadata: {"plan": "PRO"}
  // Only apply if there is no explicit canceled row in Postgres.
  if (plan === "FREE" && subscriptionStatus !== "canceled" && clerkUser) {
    const metaPlan = String(
      (clerkUser.publicMetadata as Record<string, unknown> | undefined)?.plan ??
        ""
    ).toUpperCase();
    if (metaPlan === "STANDARD" || metaPlan === "PRO") {
      plan = metaPlan;
      subscriptionStatus = "active";
      await sql`
        INSERT INTO subscriptions (user_id, plan, status, updated_at)
        VALUES (${userId}, ${metaPlan}, 'active', NOW())
        ON CONFLICT (user_id)
        DO UPDATE SET plan = EXCLUDED.plan, status = 'active', updated_at = NOW()
      `.catch(() => {});
    }
  }

  return buildEntitlements(userId, plan, savedInvoiceCount, {
    isTrialing,
    trialEndsAt,
    trialDaysLeft,
    hasUsedTrial,
    subscriptionStatus,
    currentPeriodEnd,
    isAdmin,
  });
}
