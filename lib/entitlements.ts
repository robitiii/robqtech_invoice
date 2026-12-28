import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
import { ensureSchema, getSql } from "./db";
import { UserEntitlements, UserPlan } from "@/types/invoice";

export const MAX_FREE_SAVED_INVOICES = 5;
export const ADMIN_EMAIL = "robqtech@gmail.com";
export const DEFAULT_ADMIN_EMAILS = [
  "robqtech@gmail.com",
  "robitiierady@gmail.com",
] as const;

export function getAdminEmails(): Set<string> {
  const set = new Set<string>(
    DEFAULT_ADMIN_EMAILS.map((e) => e.trim().toLowerCase())
  );
  const envRaw = process.env.ADMIN_EMAILS ?? "";
  for (const part of envRaw.split(",")) {
    const cleaned = part.trim().toLowerCase();
    if (cleaned) set.add(cleaned);
  }
  return set;
}

export function isAdminEmail(email: string | null | undefined): boolean {
  const normalized = (email ?? "").trim().toLowerCase();
  if (!normalized) return false;
  return getAdminEmails().has(normalized);
}

type ClerkEmailLike = {
  emailAddress?: string | null;
  verification?: { status?: string | null } | null;
};

type ClerkUserLike = {
  primaryEmailAddress?: ClerkEmailLike | null;
  emailAddresses?: ClerkEmailLike[] | null;
};

function isEmailVerified(entry: ClerkEmailLike | null | undefined): boolean {
  if (!entry?.emailAddress) return false;
  if (entry.verification === undefined || entry.verification === null) {
    return true;
  }
  return entry.verification.status === "verified";
}

export function getAdminMatchFromClerkUser(
  user: ClerkUserLike | null | undefined
): { isAdmin: boolean; matchedEmail: string | null } {
  if (!user) return { isAdmin: false, matchedEmail: null };

  for (const entry of user.emailAddresses ?? []) {
    const addr = (entry?.emailAddress ?? "").trim().toLowerCase();
    if (addr && isEmailVerified(entry) && isAdminEmail(addr)) {
      return { isAdmin: true, matchedEmail: addr };
    }
  }

  const primary = user.primaryEmailAddress;
  const primaryAddr = (primary?.emailAddress ?? "").trim().toLowerCase();
  if (primaryAddr && isEmailVerified(primary) && isAdminEmail(primaryAddr)) {
    return { isAdmin: true, matchedEmail: primaryAddr };
  }

  return { isAdmin: false, matchedEmail: null };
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
  const isAdmin = Boolean(trial?.isAdmin);
  const effectivePlan: UserPlan = isAdmin ? "PRO" : plan;
  const isStandardOrPro =
    effectivePlan === "STANDARD" || effectivePlan === "PRO";
  const isPro = effectivePlan === "PRO";

  return {
    authenticated: Boolean(userId),
    userId,
    plan: effectivePlan,
    savedInvoiceCount,
    maxFreeInvoices: MAX_FREE_SAVED_INVOICES,
    canRemoveBranding: isStandardOrPro,
    canUseClientDirectory: isStandardOrPro,
    canSendToClient: isPro,
    canEmbedPayNow: isPro,
    isTrialing: isAdmin ? false : (trial?.isTrialing ?? false),
    trialEndsAt: isAdmin ? null : (trial?.trialEndsAt ?? null),
    trialDaysLeft: isAdmin ? 0 : (trial?.trialDaysLeft ?? 0),
    hasUsedTrial: isAdmin ? false : (trial?.hasUsedTrial ?? false),
    subscriptionStatus: isAdmin
      ? "active"
      : (trial?.subscriptionStatus ?? "none"),
    currentPeriodEnd: isAdmin ? null : (trial?.currentPeriodEnd ?? null),
    isAdmin,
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

  // Only trust server-managed subscriptions.user_email — never user-editable profile fields.
  const rows = await sql`
    SELECT
      (SELECT COUNT(*)::int FROM invoices WHERE user_id = ${userId}) AS total_invoices,
      s.plan,
      s.status,
      s.current_period_end,
      s.user_email AS sub_email
    FROM (SELECT 1) AS dummy
    LEFT JOIN subscriptions s ON s.user_id = ${userId}
    LIMIT 1
  `;

  const row = rows[0];
  const savedInvoiceCount = Number(row?.total_invoices ?? 0);
  const subEmail = String(row?.sub_email ?? "").trim();
  let knownEmail = subEmail;

  let isAdmin = isAdminEmail(subEmail);
  let matchedAdminEmail: string | null = isAdmin ? subEmail.toLowerCase() : null;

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

  const shouldLookupClerk =
    !isAdmin &&
    (isCallerTargetUser
      ? !subEmail || !row?.plan || String(row?.status ?? "") !== "active"
      : !subEmail && (!row?.plan || String(row?.status ?? "") !== "active"));

  if (shouldLookupClerk) {
    try {
      if (isCallerTargetUser) {
        targetClerkUser = await currentUser();
      } else {
        const client = await clerkClient();
        targetClerkUser = await client.users.getUser(userId);
      }

      const adminMatch = getAdminMatchFromClerkUser(targetClerkUser);
      if (adminMatch.isAdmin) {
        isAdmin = true;
        matchedAdminEmail = adminMatch.matchedEmail;
      }

      const fetchedEmail =
        targetClerkUser?.primaryEmailAddress?.emailAddress ??
        targetClerkUser?.emailAddresses?.[0]?.emailAddress ??
        "";
      if (!knownEmail && fetchedEmail) {
        knownEmail = fetchedEmail;
      }
    } catch {
      // Non-fatal if Clerk lookup fails or outside request context
    }
  }

  // Platform Owner / Admin always has permanent unlimited Pro access.
  if (isAdmin) {
    const needsAdminSync =
      String(row?.plan ?? "").toUpperCase() !== "PRO" ||
      String(row?.status ?? "") !== "active" ||
      Boolean(row?.current_period_end) ||
      !isAdminEmail(subEmail);

    if (needsAdminSync) {
      await sql`
        INSERT INTO subscriptions (user_id, user_email, plan, status, current_period_end, updated_at)
        VALUES (${userId}, ${matchedAdminEmail}, 'PRO', 'active', NULL, NOW())
        ON CONFLICT (user_id)
        DO UPDATE SET
          user_email = COALESCE(EXCLUDED.user_email, subscriptions.user_email),
          plan = 'PRO',
          status = 'active',
          current_period_end = NULL,
          updated_at = NOW()
      `.catch(() => {});
    }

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
    isAdmin: false,
  });
}
