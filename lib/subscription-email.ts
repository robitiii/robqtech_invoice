import { formatDisplayDate } from "./invoice-utils";

export async function sendSubscriptionWelcomeEmail({
  toEmail,
  planLabel,
  endDateIso,
  isTrial,
  origin,
}: {
  toEmail: string;
  planLabel: string;
  endDateIso: string;
  isTrial: boolean;
  origin: string;
}): Promise<boolean> {
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey || !toEmail) return false;

  const endDateLabel = formatDisplayDate(endDateIso.slice(0, 10));
  const subject = isTrial
    ? `Your 7-Day Pro Free Trial is Active (Ends ${endDateLabel})`
    : `Welcome to RobQTech Billing ${planLabel}`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `sub-welcome-${toEmail}-${endDateIso.slice(0, 10)}`,
    },
    body: JSON.stringify({
      from:
        process.env.RESEND_FROM_EMAIL ||
        "RobQTech Billing <onboarding@resend.dev>",
      to: [toEmail],
      subject,
      html: `
        <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
          <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
            <div style="height:6px;background:#065f46;"></div>
            <div style="padding:24px;">
              <p style="margin:0 0 6px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#065f46;">
                RobQTech Billing &bull; ${planLabel}
              </p>
              <h1 style="margin:0 0 14px;font-size:20px;color:#0f172a;">
                ${isTrial ? "Your 7-Day Pro Free Trial is Active!" : `You're subscribed to ${planLabel}`}
              </h1>
              <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">
                You now have full access to automated overdue follow-ups, direct client emails, hosted <code>/i/[id]</code> payment links, Client Directory, and white-label PDFs.
              </p>
              <div style="margin:18px 0;padding:14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;color:#334155;">
                <p style="margin:0 0 6px;"><strong>${isTrial ? "Trial Ends On:" : "Next Billing Date:"}</strong> ${endDateLabel}</p>
                <p style="margin:0 0 6px;"><strong>Advance Reminder:</strong> We will email you a reminder before your billing date so there are never any surprises.</p>
                <p style="margin:0;"><strong>Cancel Anytime:</strong> You can cancel in one click from your Dashboard &rarr; Account page at any time.</p>
              </div>
              <p style="margin:22px 0 0;">
                <a href="${origin}/dashboard" style="display:inline-block;padding:12px 20px;background:#0284c7;color:#ffffff;text-decoration:none;border-radius:8px;font-size:13px;font-weight:700;">
                  Open Dashboard / Manage Plan
                </a>
              </p>
            </div>
            <div style="padding:12px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:11px;color:#94a3b8;">
              RobQTech Billing &bull; robqtech.co.za
            </div>
          </div>
        </div>
      `,
    }),
  }).catch(() => null);

  return Boolean(res && res.ok);
}

export async function sendPreBillingReminderEmail({
  toEmail,
  endDateIso,
  origin,
}: {
  toEmail: string;
  endDateIso: string;
  origin: string;
}): Promise<boolean> {
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey || !toEmail) return false;

  const endDateLabel = formatDisplayDate(endDateIso.slice(0, 10));

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `prebill-${toEmail}-${endDateIso.slice(0, 10)}`,
    },
    body: JSON.stringify({
      from:
        process.env.RESEND_FROM_EMAIL ||
        "RobQTech Billing <onboarding@resend.dev>",
      to: [toEmail],
      subject: `Reminder: Your RobQTech Billing Pro Trial Ends on ${endDateLabel}`,
      html: `
        <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
          <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
            <div style="height:6px;background:#0284c7;"></div>
            <div style="padding:24px;">
              <h1 style="margin:0 0 12px;font-size:20px;color:#0f172a;">
                Your Pro trial ends on ${endDateLabel}
              </h1>
              <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">
                As promised, here is your advance reminder before your 7-day Pro trial ends. Keep automated overdue follow-ups and client delivery active for <strong>R89.99/mo</strong>, or cancel anytime with one click in your Account settings.
              </p>
              <p style="margin:20px 0 0;">
                <a href="${origin}/dashboard" style="display:inline-block;padding:12px 20px;background:#065f46;color:#ffffff;text-decoration:none;border-radius:8px;font-size:13px;font-weight:700;">
                  Manage or Cancel Plan
                </a>
              </p>
            </div>
            <div style="padding:12px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:11px;color:#94a3b8;">
              RobQTech Billing &bull; robqtech.co.za
            </div>
          </div>
        </div>
      `,
    }),
  }).catch(() => null);

  return Boolean(res && res.ok);
}
