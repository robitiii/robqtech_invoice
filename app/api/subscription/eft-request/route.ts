import crypto from "node:crypto";
import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

function signActivationToken(payload: string): string {
  const secret = process.env.CLERK_SECRET_KEY || "robqtech-dev-secret";
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    plan?: string;
    reference?: string;
  };
  const plan =
    String(body.plan ?? "").toUpperCase() === "STANDARD" ? "STANDARD" : "PRO";
  const amount = plan === "STANDARD" ? "R29.99" : "R89.99";

  const user = await currentUser();
  const userEmail =
    user?.primaryEmailAddress?.emailAddress ??
    user?.emailAddresses?.[0]?.emailAddress ??
    "Unknown email";
  const userName = user?.fullName || userEmail;
  const reference =
    (body.reference ?? "").trim() || `ROQ-${userId.slice(-6).toUpperCase()}`;

  const exp = Date.now() + 72 * 3600 * 1000;
  const rawPayload = `${userId}|${plan}|${exp}`;
  const sig = signActivationToken(rawPayload);
  const activateUrl = `${req.nextUrl.origin}/api/subscription/eft-activate?uid=${encodeURIComponent(
    userId
  )}&plan=${plan}&exp=${exp}&sig=${sig}&email=${encodeURIComponent(userEmail)}`;

  const resendKey = process.env.RESEND_API_KEY;
  const adminEmail =
    process.env.ADMIN_ALERT_EMAIL ||
    process.env.RESEND_ADMIN_EMAIL ||
    "robqtech@gmail.com";

  if (resendKey && adminEmail) {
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
        to: [adminEmail],
        subject: `PayShap/EFT Upgrade Request: ${plan} (${amount}) — ${userEmail}`,
        html: `
          <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
            <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
              <div style="height:6px;background:#1a73e8;"></div>
              <div style="padding:24px;">
                <p style="margin:0 0 6px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#1a73e8;">
                  PayShap / Instant EFT Upgrade Request
                </p>
                <h1 style="margin:0 0 12px;font-size:20px;color:#0f172a;">
                  ${userName} requested ${plan} (${amount}/mo)
                </h1>
                <div style="margin:16px 0;padding:14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;color:#334155;">
                  <p style="margin:0 0 6px;"><strong>User Email:</strong> ${userEmail}</p>
                  <p style="margin:0 0 6px;"><strong>Reference:</strong> ${reference}</p>
                  <p style="margin:0;"><strong>User ID:</strong> ${userId}</p>
                </div>
                <p style="margin:0 0 16px;font-size:13px;color:#475569;">
                  Once you confirm the PayShap / EFT deposit in your banking app, click below to activate ${plan} for 30 days:
                </p>
                <a href="${activateUrl}" style="display:inline-block;padding:12px 22px;background:#065f46;color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:700;">
                  Approve &amp; Activate ${plan}
                </a>
              </div>
            </div>
          </div>
        `,
      }),
    }).catch(() => {});
  }

  return NextResponse.json({ ok: true, reference, plan }, { status: 200 });
}
