import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";

function verifyActivationToken(
  uid: string,
  plan: string,
  exp: number,
  sig: string
): boolean {
  if (!uid || !plan || !exp || !sig || Date.now() > exp) return false;
  const secret = process.env.CLERK_SECRET_KEY || "robqtech-dev-secret";
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${uid}|${plan}|${exp}`)
    .digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig));
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  const uid = req.nextUrl.searchParams.get("uid") ?? "";
  const rawPlan = (req.nextUrl.searchParams.get("plan") ?? "").toUpperCase();
  const plan = rawPlan === "STANDARD" ? "STANDARD" : rawPlan === "PRO" ? "PRO" : "";
  const exp = Number(req.nextUrl.searchParams.get("exp") ?? 0);
  const sig = req.nextUrl.searchParams.get("sig") ?? "";
  const email = req.nextUrl.searchParams.get("email") ?? "";
  const reqId = req.nextUrl.searchParams.get("reqId") ?? "";

  if (!verifyActivationToken(uid, plan, exp, sig)) {
    return new NextResponse(
      "<html><body style='font-family:sans-serif;padding:40px;'><h2>Invalid or expired activation link.</h2></body></html>",
      { status: 403, headers: { "Content-Type": "text/html" } }
    );
  }

  await ensureSchema();
  const sql = getSql();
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

  if (reqId) {
    await sql`
      UPDATE eft_upgrade_requests
      SET status = 'approved', reviewed_at = NOW()
      WHERE id = ${reqId} AND user_id = ${uid}
    `;
  } else {
    await sql`
      UPDATE eft_upgrade_requests
      SET status = 'approved', reviewed_at = NOW()
      WHERE user_id = ${uid} AND status = 'pending'
    `;
  }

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

  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey && email && email.includes("@")) {
    const validUntilFormatted = new Date(periodEnd).toLocaleDateString("en-ZA", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from:
          process.env.RESEND_FROM_EMAIL ||
          "RobQTech Billing <onboarding@resend.dev>",
        to: [email],
        subject: `Your RobQTech Billing ${plan} Plan is Active!`,
        html: `
          <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
            <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
              <div style="height:6px;background:#065f46;"></div>
              <div style="padding:24px;">
                <h1 style="margin:0 0 12px;font-size:20px;color:#065f46;">Payment Verified — ${plan} Activated!</h1>
                <p style="margin:0 0 12px;font-size:14px;color:#334155;">
                  Thank you! Your PayShap / Instant EFT payment has been confirmed and your <strong>${plan}</strong> plan is now active until <strong>${validUntilFormatted}</strong>.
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

  return new NextResponse(
    `<html><body style="font-family:Inter,Arial,sans-serif;padding:40px;background:#f8fafc;color:#0f172a;">
      <div style="max-width:480px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">
        <h2 style="color:#065f46;margin-top:0;">${plan} Activated!</h2>
        <p>Account <strong>${email || uid}</strong> has been upgraded to <strong>${plan}</strong> for 30 days.</p>
      </div>
    </body></html>`,
    { status: 200, headers: { "Content-Type": "text/html" } }
  );
}
