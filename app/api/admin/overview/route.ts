import crypto from "node:crypto";
import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
import type { User } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { getAdminMatchFromClerkUser, isAdminEmail } from "@/lib/entitlements";

interface AdminUserRecord {
  userId: string;
  userEmail: string;
  fullName: string;
  businessName: string;
  plan: string;
  status: string;
  effectiveBadge: string;
  isOwner: boolean;
  currentPeriodEnd: string | null;
  invoiceCount: number;
  updatedAt: string | null;
  createdAt: string | null;
  lastSignInAt: string | null;
}

async function fetchAllClerkUsers(): Promise<User[]> {
  try {
    const client = await clerkClient();
    const collected: User[] = [];
    const pageSize = 500;
    const maxPages = 4; // 2,000 users cap

    for (let page = 0; page < maxPages; page++) {
      const res = await client.users.getUserList({
        limit: pageSize,
        offset: page * pageSize,
        orderBy: "-created_at",
      });
      collected.push(...res.data);
      if (res.data.length < pageSize) break;
    }
    return collected;
  } catch (err) {
    console.warn("Admin overview: Clerk user list fetch failed:", err);
    return [];
  }
}

async function requireAdmin() {
  const { userId } = await auth();
  if (!userId) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  const user = await currentUser();
  const adminMatch = getAdminMatchFromClerkUser(user);
  if (!adminMatch.isAdmin) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  const email =
    adminMatch.matchedEmail ??
    user?.primaryEmailAddress?.emailAddress ??
    user?.emailAddresses?.[0]?.emailAddress ??
    "";
  return { userId, email };
}

export async function GET() {
  const gate = await requireAdmin();
  if ("error" in gate && gate.error) return gate.error;

  await ensureSchema();
  const sql = getSql();

  const [userRows, clerkUsers, requestRows] = await Promise.all([
    sql`
      WITH all_users AS (
        SELECT user_id FROM subscriptions
        UNION
        SELECT user_id FROM invoices
        UNION
        SELECT user_id FROM eft_upgrade_requests
        UNION
        SELECT user_id FROM business_profiles
        UNION
        SELECT user_id FROM payfast_checkouts
      ),
      inv_counts AS (
        SELECT user_id, COUNT(*)::int AS invoice_count
        FROM invoices
        GROUP BY user_id
      )
      SELECT
        u.user_id,
        COALESCE(s.plan, 'FREE') AS plan,
        COALESCE(s.status, 'none') AS status,
        s.current_period_end,
        COALESCE(s.user_email, '') AS sub_email,
        COALESCE(NULLIF(s.user_email, ''), bp.profile_json->>'email', '') AS user_email,
        COALESCE(bp.profile_json->>'name', '') AS business_name,
        COALESCE(ic.invoice_count, 0) AS invoice_count,
        s.updated_at
      FROM all_users u
      LEFT JOIN subscriptions s ON s.user_id = u.user_id
      LEFT JOIN business_profiles bp ON bp.user_id = u.user_id
      LEFT JOIN inv_counts ic ON ic.user_id = u.user_id
    `,
    fetchAllClerkUsers(),
    sql`
      SELECT id, user_id, user_email, plan, amount_zar, reference_code, bank_proof_ref, status, rejection_reason, created_at, reviewed_at
      FROM eft_upgrade_requests
      ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at DESC
      LIMIT 100
    `,
  ]);

  const nowMs = Date.now();
  const userMap = new Map<string, AdminUserRecord>();

  for (const r of userRows) {
    const uid = String(r.user_id);
    const userEmail = String(r.user_email || "");
    const subEmail = String(r.sub_email || "");
    const isOwner = uid === gate.userId || isAdminEmail(subEmail);
    const rawPlan = String(r.plan || "FREE").toUpperCase();
    const rawStatus = String(r.status || "none");
    const periodEnd = r.current_period_end
      ? new Date(String(r.current_period_end)).toISOString()
      : null;
    const endMs = periodEnd ? new Date(periodEnd).getTime() : null;

    let effectiveBadge = "FREE";
    if (isOwner) {
      effectiveBadge = "OWNER";
    } else if (rawStatus === "canceled") {
      effectiveBadge = "CANCELED";
    } else if (rawStatus === "trialing") {
      if (endMs && endMs > nowMs) {
        effectiveBadge = "PRO TRIAL";
      } else {
        effectiveBadge = "EXPIRED";
      }
    } else if (rawStatus === "active") {
      if (endMs && endMs <= nowMs) {
        effectiveBadge = "EXPIRED";
      } else if (rawPlan === "PRO" || rawPlan === "STANDARD") {
        effectiveBadge = rawPlan;
      }
    }

    userMap.set(uid, {
      userId: uid,
      userEmail,
      fullName: "",
      businessName: String(r.business_name || ""),
      plan: isOwner ? "PRO" : rawPlan,
      status: isOwner ? "active" : rawStatus,
      effectiveBadge,
      isOwner,
      currentPeriodEnd: isOwner ? null : periodEnd,
      invoiceCount: Number(r.invoice_count ?? 0),
      updatedAt: r.updated_at
        ? new Date(String(r.updated_at)).toISOString()
        : null,
      createdAt: null,
      lastSignInAt: null,
    });
  }

  for (const cu of clerkUsers) {
    const uid = cu.id;
    const clerkEmail =
      cu.primaryEmailAddress?.emailAddress ??
      cu.emailAddresses?.[0]?.emailAddress ??
      "";
    const fullName = [cu.firstName, cu.lastName].filter(Boolean).join(" ").trim();
    const createdAt = cu.createdAt
      ? new Date(cu.createdAt).toISOString()
      : null;
    const lastSignInAt = cu.lastSignInAt
      ? new Date(cu.lastSignInAt).toISOString()
      : null;

    const clerkAdmin = getAdminMatchFromClerkUser(cu).isAdmin;
    const existing = userMap.get(uid);
    if (existing) {
      const finalEmail = existing.userEmail || clerkEmail;
      const isOwner = existing.isOwner || uid === gate.userId || clerkAdmin;
      userMap.set(uid, {
        ...existing,
        userEmail: finalEmail,
        fullName,
        isOwner,
        plan: isOwner ? "PRO" : existing.plan,
        status: isOwner ? "active" : existing.status,
        effectiveBadge: isOwner ? "OWNER" : existing.effectiveBadge,
        currentPeriodEnd: isOwner ? null : existing.currentPeriodEnd,
        createdAt,
        lastSignInAt,
      });
    } else {
      const isOwner = uid === gate.userId || clerkAdmin;
      userMap.set(uid, {
        userId: uid,
        userEmail: clerkEmail,
        fullName,
        businessName: "",
        plan: isOwner ? "PRO" : "FREE",
        status: isOwner ? "active" : "none",
        effectiveBadge: isOwner ? "OWNER" : "FREE",
        isOwner,
        currentPeriodEnd: null,
        invoiceCount: 0,
        updatedAt: null,
        createdAt,
        lastSignInAt,
      });
    }
  }

  const users = Array.from(userMap.values()).sort((a, b) => {
    const aMax = Math.max(
      a.lastSignInAt ? new Date(a.lastSignInAt).getTime() : 0,
      a.createdAt ? new Date(a.createdAt).getTime() : 0,
      a.updatedAt ? new Date(a.updatedAt).getTime() : 0
    );
    const bMax = Math.max(
      b.lastSignInAt ? new Date(b.lastSignInAt).getTime() : 0,
      b.createdAt ? new Date(b.createdAt).getTime() : 0,
      b.updatedAt ? new Date(b.updatedAt).getTime() : 0
    );
    return bMax - aMax;
  });

  const requests = requestRows.map((r) => ({
    id: String(r.id),
    userId: String(r.user_id),
    userEmail: String(r.user_email),
    plan: String(r.plan),
    amountZar: Number(r.amount_zar),
    referenceCode: String(r.reference_code),
    bankProofRef: String(r.bank_proof_ref),
    status: String(r.status),
    rejectionReason: r.rejection_reason ? String(r.rejection_reason) : null,
    createdAt: new Date(String(r.created_at)).toISOString(),
    reviewedAt: r.reviewed_at
      ? new Date(String(r.reviewed_at)).toISOString()
      : null,
  }));

  const customers = users.filter((u) => !u.isOwner);
  const last24hMs = nowMs - 24 * 60 * 60 * 1000;
  const activeProCount = customers.filter(
    (u) => u.effectiveBadge === "PRO"
  ).length;
  const activeStandardCount = customers.filter(
    (u) => u.effectiveBadge === "STANDARD"
  ).length;
  const freeUsers = customers.filter((u) => u.effectiveBadge === "FREE").length;
  const signedInLast24h = customers.filter((u) => {
    const lastSeenMs = u.lastSignInAt ? new Date(u.lastSignInAt).getTime() : 0;
    const joinedMs = u.createdAt ? new Date(u.createdAt).getTime() : 0;
    return lastSeenMs >= last24hMs || joinedMs >= last24hMs;
  }).length;

  const stats = {
    totalUsers: customers.length,
    freeUsers,
    signedInLast24h,
    activePaid: activeProCount + activeStandardCount,
    activeTrials: customers.filter((u) => u.effectiveBadge === "PRO TRIAL")
      .length,
    expiredOrCanceled: customers.filter(
      (u) => u.effectiveBadge === "EXPIRED" || u.effectiveBadge === "CANCELED"
    ).length,
    pendingRequests: requests.filter((r) => r.status === "pending").length,
    estimatedMrrZar: Number(
      (activeProCount * 89.99 + activeStandardCount * 29.99).toFixed(2)
    ),
    collectedPayShapZar: Number(
      requests
        .filter((r) => r.status === "approved")
        .reduce((sum, r) => sum + r.amountZar, 0)
        .toFixed(2)
    ),
  };

  return NextResponse.json({ stats, users, requests }, { status: 200 });
}

export async function POST(req: NextRequest) {
  const gate = await requireAdmin();
  if ("error" in gate && gate.error) return gate.error;

  const body = (await req.json().catch(() => ({}))) as {
    requestId?: string;
    targetUserId?: string;
    targetEmail?: string;
    reason?: string;
    action?: "approve" | "reject" | "grant_pro" | "grant_standard" | "revoke";
  };
  const requestId = String(body.requestId ?? "").trim();
  const targetUserId = String(body.targetUserId ?? "").trim();
  const targetEmail = String(body.targetEmail ?? "").trim();
  const reason = String(body.reason ?? "").trim();
  const action = body.action;

  await ensureSchema();
  const sql = getSql();
  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL || "RobQTech Billing <onboarding@resend.dev>";

  // Direct Admin user grant / revoke actions (tracked in payment ledger)
  if (
    action === "grant_pro" ||
    action === "grant_standard" ||
    action === "revoke"
  ) {
    if (!targetUserId) {
      return NextResponse.json(
        { error: "Missing targetUserId" },
        { status: 400 }
      );
    }

    if (action === "revoke") {
      await sql`
        INSERT INTO subscriptions (user_id, plan, status, current_period_end, user_email, updated_at)
        VALUES (${targetUserId}, 'FREE', 'canceled', NULL, ${targetEmail || null}, NOW())
        ON CONFLICT (user_id)
        DO UPDATE SET
          plan = 'FREE',
          status = 'canceled',
          current_period_end = NULL,
          updated_at = NOW()
      `;
      return NextResponse.json({ ok: true, status: "revoked" }, { status: 200 });
    }

    const plan = action === "grant_standard" ? "STANDARD" : "PRO";
    const amountNum = plan === "STANDARD" ? 29.99 : 89.99;
    const periodEnd = new Date(Date.now() + 30 * 86400000).toISOString();

    await sql`
      INSERT INTO subscriptions (user_id, plan, status, current_period_end, user_email, updated_at)
      VALUES (${targetUserId}, ${plan}, 'active', ${periodEnd}::timestamptz, ${targetEmail || null}, NOW())
      ON CONFLICT (user_id)
      DO UPDATE SET
        plan = EXCLUDED.plan,
        status = 'active',
        current_period_end = EXCLUDED.current_period_end,
        user_email = COALESCE(EXCLUDED.user_email, subscriptions.user_email),
        updated_at = NOW()
    `;

    await sql`
      INSERT INTO eft_upgrade_requests (
        id, user_id, user_email, plan, amount_zar, reference_code, bank_proof_ref, status, reviewed_at
      )
      VALUES (
        ${crypto.randomUUID()},
        ${targetUserId},
        ${targetEmail || targetUserId},
        ${plan},
        ${amountNum},
        'ADMIN-GRANT',
        'Direct Admin / WhatsApp POP Activation',
        'approved',
        NOW()
      )
    `;

    await sql`
      INSERT INTO notifications (id, user_id, title, body)
      VALUES (
        ${crypto.randomUUID()},
        ${targetUserId},
        ${`${plan} Plan Activated`},
        ${`Your ${plan} plan has been activated by RobQTech Admin for 30 days.`}
      )
    `.catch(() => {});

    if (resendKey && targetEmail.includes("@")) {
      const validUntilFormatted = new Date(periodEnd).toLocaleDateString(
        "en-ZA",
        { day: "numeric", month: "short", year: "numeric" }
      );
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [targetEmail],
          subject: `Your RobQTech Billing ${plan} Plan is Active!`,
          html: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
              <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                <div style="height:6px;background:#065f46;"></div>
                <div style="padding:24px;">
                  <h1 style="margin:0 0 12px;font-size:20px;color:#065f46;">${plan} Plan Activated!</h1>
                  <p style="margin:0 0 12px;font-size:14px;color:#334155;">
                    Your <strong>${plan}</strong> plan has been activated by RobQTech Admin and is valid until <strong>${validUntilFormatted}</strong>.
                  </p>
                  <a href="${req.nextUrl.origin}/dashboard" style="display:inline-block;padding:12px 20px;background:#1a73e8;color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:700;">
                    Open Dashboard
                  </a>
                </div>
              </div>
            </div>
          `,
        }),
      }).catch(() => {});
    }

    return NextResponse.json({ ok: true, status: "granted", plan }, { status: 200 });
  }

  if (!requestId || (action !== "approve" && action !== "reject")) {
    return NextResponse.json(
      { error: "Invalid requestId or action" },
      { status: 400 }
    );
  }

  const rows = await sql`
    SELECT id, user_id, user_email, plan, reference_code, status
    FROM eft_upgrade_requests
    WHERE id = ${requestId}
    LIMIT 1
  `;

  if (rows.length === 0) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 });
  }

  const reqRow = rows[0];
  const uid = String(reqRow.user_id);
  const email = String(reqRow.user_email || "");
  const plan =
    String(reqRow.plan).toUpperCase() === "STANDARD" ? "STANDARD" : "PRO";
  const referenceCode = String(reqRow.reference_code);

  if (action === "approve") {
    const periodEnd = new Date(Date.now() + 30 * 86400000).toISOString();

    await sql`
      INSERT INTO subscriptions (user_id, plan, status, current_period_end, user_email, updated_at)
      VALUES (${uid}, ${plan}, 'active', ${periodEnd}::timestamptz, ${email || null}, NOW())
      ON CONFLICT (user_id)
      DO UPDATE SET
        plan = EXCLUDED.plan,
        status = 'active',
        current_period_end = EXCLUDED.current_period_end,
        user_email = COALESCE(EXCLUDED.user_email, subscriptions.user_email),
        updated_at = NOW()
    `;

    await sql`
      UPDATE eft_upgrade_requests
      SET status = 'approved', reviewed_at = NOW()
      WHERE id = ${requestId}
    `;

    await sql`
      INSERT INTO notifications (id, user_id, title, body)
      VALUES (
        ${crypto.randomUUID()},
        ${uid},
        ${`${plan} Plan Activated`},
        ${`Payment verified! Your ${plan} plan is now active for 30 days.`}
      )
    `.catch(() => {});

    if (resendKey && email.includes("@")) {
      const validUntilFormatted = new Date(periodEnd).toLocaleDateString(
        "en-ZA",
        { day: "numeric", month: "short", year: "numeric" }
      );
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [email],
          subject: `Your RobQTech Billing ${plan} Plan is Active!`,
          html: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
              <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                <div style="height:6px;background:#065f46;"></div>
                <div style="padding:24px;">
                  <h1 style="margin:0 0 12px;font-size:20px;color:#065f46;">Payment Verified — ${plan} Activated!</h1>
                  <p style="margin:0 0 12px;font-size:14px;color:#334155;">
                    Thank you! Your PayFast subscription payment (${referenceCode}) has been confirmed and your <strong>${plan}</strong> plan is now active until <strong>${validUntilFormatted}</strong>.
                  </p>
                  <a href="${req.nextUrl.origin}/dashboard" style="display:inline-block;padding:12px 20px;background:#1a73e8;color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:700;">
                    Open Dashboard
                  </a>
                </div>
              </div>
            </div>
          `,
        }),
      }).catch(() => {});
    }

    return NextResponse.json({ ok: true, status: "approved" }, { status: 200 });
  }

  // Reject action
  const rejectionNote =
    reason ||
    "We could not verify your subscription payment confirmation yet.";

  await sql`
    UPDATE eft_upgrade_requests
    SET status = 'rejected', rejection_reason = ${rejectionNote}, reviewed_at = NOW()
    WHERE id = ${requestId}
  `;

  await sql`
    INSERT INTO notifications (id, user_id, title, body)
    VALUES (
      ${crypto.randomUUID()},
      ${uid},
      'Subscription Payment Not Verified',
      ${`Ref ${referenceCode}: ${rejectionNote} Please WhatsApp or call +27 79 174 0427 with your proof of payment.`}
    )
  `.catch(() => {});

  if (resendKey && email.includes("@")) {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email],
        subject: `Action Needed: Payment Reference ${referenceCode}`,
        html: `
          <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
            <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
              <div style="height:6px;background:#dc2626;"></div>
              <div style="padding:24px;">
                <h1 style="margin:0 0 12px;font-size:20px;color:#991b1b;">Payment Could Not Be Verified</h1>
                <p style="margin:0 0 12px;font-size:14px;color:#334155;">
                  Regarding your subscription payment submission for reference <strong>${referenceCode}</strong>:
                </p>
                <div style="margin:12px 0;padding:12px 14px;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;font-size:13px;color:#991b1b;">
                  <strong>Admin Note:</strong> ${rejectionNote}
                </div>
                <p style="margin:12px 0 0;font-size:13px;color:#475569;">
                  Please send your proof of payment on WhatsApp or call <strong>+27 79 174 0427</strong>, or re-submit your reference in Account &amp; Plan.
                </p>
              </div>
            </div>
          </div>
        `,
      }),
    }).catch(() => {});
  }

  return NextResponse.json({ ok: true, status: "rejected" }, { status: 200 });
}
