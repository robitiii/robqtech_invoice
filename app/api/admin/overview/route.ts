import crypto from "node:crypto";
import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { isAdminEmail } from "@/lib/entitlements";

async function requireAdmin() {
  const { userId } = await auth();
  if (!userId) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  const user = await currentUser();
  const email =
    user?.primaryEmailAddress?.emailAddress ??
    user?.emailAddresses?.[0]?.emailAddress ??
    "";
  if (!isAdminEmail(email)) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { userId, email };
}

export async function GET() {
  const gate = await requireAdmin();
  if ("error" in gate && gate.error) return gate.error;

  await ensureSchema();
  const sql = getSql();

  const userRows = await sql`
    WITH all_users AS (
      SELECT user_id FROM subscriptions
      UNION
      SELECT user_id FROM invoices
      UNION
      SELECT user_id FROM eft_upgrade_requests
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
      COALESCE(NULLIF(s.user_email, ''), bp.email, '') AS user_email,
      COALESCE(bp.business_name, '') AS business_name,
      COALESCE(ic.invoice_count, 0) AS invoice_count,
      s.updated_at
    FROM all_users u
    LEFT JOIN subscriptions s ON s.user_id = u.user_id
    LEFT JOIN business_profiles bp ON bp.user_id = u.user_id
    LEFT JOIN inv_counts ic ON ic.user_id = u.user_id
    ORDER BY s.updated_at DESC NULLS LAST, ic.invoice_count DESC
  `;

  const nowMs = Date.now();
  const users = userRows.map((r) => {
    const rawPlan = String(r.plan || "FREE").toUpperCase();
    const rawStatus = String(r.status || "none");
    const periodEnd = r.current_period_end
      ? new Date(String(r.current_period_end)).toISOString()
      : null;
    const endMs = periodEnd ? new Date(periodEnd).getTime() : null;

    let effectiveBadge = "FREE";
    if (rawStatus === "canceled") {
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

    return {
      userId: String(r.user_id),
      userEmail: String(r.user_email || ""),
      businessName: String(r.business_name || ""),
      plan: rawPlan,
      status: rawStatus,
      effectiveBadge,
      currentPeriodEnd: periodEnd,
      invoiceCount: Number(r.invoice_count ?? 0),
      updatedAt: r.updated_at
        ? new Date(String(r.updated_at)).toISOString()
        : null,
    };
  });

  const requestRows = await sql`
    SELECT id, user_id, user_email, plan, amount_zar, reference_code, bank_proof_ref, status, created_at, reviewed_at
    FROM eft_upgrade_requests
    ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at DESC
    LIMIT 100
  `;

  const requests = requestRows.map((r) => ({
    id: String(r.id),
    userId: String(r.user_id),
    userEmail: String(r.user_email),
    plan: String(r.plan),
    amountZar: Number(r.amount_zar),
    referenceCode: String(r.reference_code),
    bankProofRef: String(r.bank_proof_ref),
    status: String(r.status),
    createdAt: new Date(String(r.created_at)).toISOString(),
    reviewedAt: r.reviewed_at
      ? new Date(String(r.reviewed_at)).toISOString()
      : null,
  }));

  const stats = {
    totalUsers: users.length,
    activePaid: users.filter(
      (u) => u.effectiveBadge === "PRO" || u.effectiveBadge === "STANDARD"
    ).length,
    activeTrials: users.filter((u) => u.effectiveBadge === "PRO TRIAL").length,
    expiredOrCanceled: users.filter(
      (u) => u.effectiveBadge === "EXPIRED" || u.effectiveBadge === "CANCELED"
    ).length,
    pendingRequests: requests.filter((r) => r.status === "pending").length,
  };

  return NextResponse.json({ stats, users, requests }, { status: 200 });
}

export async function POST(req: NextRequest) {
  const gate = await requireAdmin();
  if ("error" in gate && gate.error) return gate.error;

  const body = (await req.json().catch(() => ({}))) as {
    requestId?: string;
    action?: "approve" | "reject";
  };
  const requestId = String(body.requestId ?? "").trim();
  const action = body.action;

  if (!requestId || (action !== "approve" && action !== "reject")) {
    return NextResponse.json(
      { error: "Invalid requestId or action" },
      { status: 400 }
    );
  }

  await ensureSchema();
  const sql = getSql();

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

  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL || "RobQTech Billing <onboarding@resend.dev>";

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
      INSERT INTO notifications (id, user_id, title, message, type)
      VALUES (
        ${crypto.randomUUID()},
        ${uid},
        ${`${plan} Plan Activated`},
        ${`Payment verified! Your ${plan} plan is now active for 30 days.`},
        'payment'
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
                    Thank you! Your PayShap / Instant EFT payment (${referenceCode}) has been confirmed and your <strong>${plan}</strong> plan is now active until <strong>${validUntilFormatted}</strong>.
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
  await sql`
    UPDATE eft_upgrade_requests
    SET status = 'rejected', reviewed_at = NOW()
    WHERE id = ${requestId}
  `;

  await sql`
    INSERT INTO notifications (id, user_id, title, message, type)
    VALUES (
      ${crypto.randomUUID()},
      ${uid},
      'PayShap Payment Not Verified',
      ${`We could not verify payment for reference ${referenceCode}. Please WhatsApp or call +27 79 174 0427 with your proof of payment.`},
      'system'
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
        subject: `Action Needed: PayShap Reference ${referenceCode}`,
        html: `
          <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
            <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
              <div style="height:6px;background:#dc2626;"></div>
              <div style="padding:24px;">
                <h1 style="margin:0 0 12px;font-size:20px;color:#991b1b;">Payment Could Not Be Verified</h1>
                <p style="margin:0 0 12px;font-size:14px;color:#334155;">
                  We could not match your PayShap / Instant EFT submission for reference <strong>${referenceCode}</strong>. Please send your proof of payment on WhatsApp or call <strong>+27 79 174 0427</strong> so we can activate your account immediately.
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
