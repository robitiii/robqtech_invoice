import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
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

  // Single combined query for invoice count, subscription row, and cached email
  const rows = await sql`
    SELECT
      (SELECT COUNT(*)::int FROM invoices WHERE user_id = ${userId}) AS total_invoices,
      s.plan,
      s.status,
      s.current_period_end,
      s.user_email AS sub_email,
      bp.profile_json->>'email' AS profile_email
    FROM (SELECT 1) AS dummy
    LEFT JOIN subscriptions s ON s.user_id = ${userId}
    LEFT JOIN business_profiles bp ON bp.user_id = ${userId}
    LIMIT 1
  `;

  const row = rows[0];
  const savedInvoiceCount = Number(row?.total_invoices ?? 0);
  let knownEmail = String(row?.sub_email || row?.profile_email || "").trim();

  // Identify whether caller owns userId so a public/cross-tenant viewer never
  // overrides or leaks the document owner's entitlements.
  let sessionUserId: string | null = null;
  try {
    const a = await auth();
    sessionUserId = a.userId ?? null;
  } catch {
    sessionUserId = null;
  }
  const isCallerTargetUser = Boolean(sessionUserId && sessionUserId === userId);

  let targetClerkUser: Awaited<ReturnType<typeof currentUser>> = null;

  if (!isAdminEmail(knownEmail) && (!knownEmail || (isCallerTargetUser && !row?.plan))) {
    try {
      if (isCallerTargetUser) {
        targetClerkUser = await currentUser();
      } else {
        const client = await clerkClient();
        targetClerkUser = await client.users.getUser(userId);
      }
      const fetchedEmail =
        targetClerkUser?.primaryEmailAddress?.emailAddress ??
        targetClerkUser?.emailAddresses?.[0]?.emailAddress ??
        "";
      if (fetchedEmail) {
        knownEmail = fetchedEmail;
      }
    } catch {
      // Non-fatal if Clerk lookup fails or outside request context
    }
  }

  const isAdmin = isAdminEmail(knownEmail);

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

  let plan: UserPlan = "FREE";
  let isTrialing = false;
  let trialEndsAt: string | null = null;
  let trialDaysLeft = 0;
  const hasUsedTrial = Boolean(row?.plan);
  let subscriptionStatus:
    | "active"
    | "trialing"
    | "canceled"
    | "expired"
    | "none" = "none";
  let currentPeriodEnd: string | null = null;

  if (row?.plan) {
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
  // Strictly scoped to targetClerkUser.id === userId and ignored if canceled in Postgres.
  if (
    plan === "FREE" &&
    subscriptionStatus !== "canceled" &&
    targetClerkUser &&
    targetClerkUser.id === userId
  ) {
    const metaPlan = String(
      (targetClerkUser.publicMetadata as Record<string, unknown> | undefined)
        ?.plan ?? ""
    ).toUpperCase();
    if (metaPlan === "STANDARD" || metaPlan === "PRO") {
      plan = metaPlan;
      subscriptionStatus = "active";
      await sql`
        INSERT INTO subscriptions (user_id, user_email, plan, status, updated_at)
        VALUES (${userId}, ${knownEmail || null}, ${metaPlan}, 'active', NOW())
        ON CONFLICT (user_id)
        DO UPDATE SET
          user_email = COALESCE(EXCLUDED.user_email, subscriptions.user_email),
          plan = EXCLUDED.plan,
          status = 'active',
          updated_at = NOW()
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
