import crypto from "node:crypto";
import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";

function signActivationToken(payload: string): string {
  const secret = process.env.CLERK_SECRET_KEY || "robqtech-dev-secret";
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

function makePerBillingReferenceCode(
  userId: string,
  plan: "STANDARD" | "PRO"
): string {
  const prefix = plan === "STANDARD" ? "STD" : "PRO";
  const userSuffix =
    userId.replace(/[^a-zA-Z0-9]/g, "").slice(-6).toUpperCase() || "USER01";
  const txnSuffix = crypto
    .randomBytes(2)
    .toString("hex")
    .slice(0, 3)
    .toUpperCase();
  return `ROQ-${prefix}-${userSuffix}-${txnSuffix}`;
}

export async function GET(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawPlan = (req.nextUrl.searchParams.get("plan") ?? "").toUpperCase();
  const plan: "STANDARD" | "PRO" =
    rawPlan === "STANDARD" ? "STANDARD" : "PRO";

  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, plan, amount_zar, reference_code, bank_proof_ref, status, rejection_reason, created_at, reviewed_at
    FROM eft_upgrade_requests
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
    LIMIT 5
  `;

  const pendingRow = rows.find((r) => String(r.status) === "pending") ?? null;
  const latestRow = rows[0] ?? null;

  const pendingRequest = pendingRow
    ? {
        id: String(pendingRow.id),
        plan: String(pendingRow.plan),
        amountZar: Number(pendingRow.amount_zar),
        referenceCode: String(pendingRow.reference_code),
        bankProofRef: String(pendingRow.bank_proof_ref),
        status: String(pendingRow.status),
        createdAt: new Date(String(pendingRow.created_at)).toISOString(),
      }
    : null;

  const latestRejectedRequest =
    !pendingRequest && latestRow && String(latestRow.status) === "rejected"
      ? {
          id: String(latestRow.id),
          plan: String(latestRow.plan),
          amountZar: Number(latestRow.amount_zar),
          referenceCode: String(latestRow.reference_code),
          bankProofRef: String(latestRow.bank_proof_ref),
          status: "rejected",
          rejectionReason: latestRow.rejection_reason
            ? String(latestRow.rejection_reason)
            : null,
          reviewedAt: latestRow.reviewed_at
            ? new Date(String(latestRow.reviewed_at)).toISOString()
            : null,
        }
      : null;

  const referenceCode =
    pendingRequest && pendingRequest.plan === plan
      ? pendingRequest.referenceCode
      : makePerBillingReferenceCode(userId, plan);

  return NextResponse.json(
    { referenceCode, pendingRequest, latestRejectedRequest },
    { status: 200 }
  );
}

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    plan?: string;
    reference?: string;
    referenceCode?: string;
    bankProofRef?: string;
  };
  const plan: "STANDARD" | "PRO" =
    String(body.plan ?? "").toUpperCase() === "STANDARD" ? "STANDARD" : "PRO";
  const amountNum = plan === "STANDARD" ? 29.99 : 89.99;
  const amountLabel = plan === "STANDARD" ? "R29.99" : "R89.99";

  const bankProofRef = String(
    body.bankProofRef ?? body.reference ?? ""
  ).trim();
  if (!bankProofRef) {
    return NextResponse.json(
      {
        error:
          "Please enter your bank or PayShap payment reference before submitting.",
      },
      { status: 400 }
    );
  }

  const candidateCode = String(body.referenceCode ?? "")
    .trim()
    .toUpperCase();
  const referenceCode = candidateCode.startsWith("ROQ-")
    ? candidateCode
    : makePerBillingReferenceCode(userId, plan);

  const user = await currentUser();
  const userEmail =
    user?.primaryEmailAddress?.emailAddress ??
    user?.emailAddresses?.[0]?.emailAddress ??
    "Unknown email";
  const userName = user?.fullName || userEmail;

  await ensureSchema();
  const sql = getSql();

  const requestId = crypto.randomUUID();
  await sql`
    INSERT INTO eft_upgrade_requests (
      id, user_id, user_email, plan, amount_zar, reference_code, bank_proof_ref, status
    )
    VALUES (
      ${requestId}, ${userId}, ${userEmail}, ${plan}, ${amountNum}, ${referenceCode}, ${bankProofRef}, 'pending'
    )
  `;

  const exp = Date.now() + 72 * 3600 * 1000;
  const rawPayload = `${userId}|${plan}|${exp}`;
  const sig = signActivationToken(rawPayload);
  const activateUrl = `${req.nextUrl.origin}/api/subscription/eft-activate?uid=${encodeURIComponent(
    userId
  )}&plan=${plan}&exp=${exp}&sig=${sig}&email=${encodeURIComponent(
    userEmail
  )}&reqId=${encodeURIComponent(requestId)}`;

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
        subject: `PayShap/EFT Upgrade Request: ${plan} (${amountLabel}) — ${userEmail}`,
        html: `
          <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
            <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
              <div style="height:6px;background:#1a73e8;"></div>
              <div style="padding:24px;">
                <p style="margin:0 0 6px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#1a73e8;">
                  PayShap / Instant EFT Upgrade Request
                </p>
                <h1 style="margin:0 0 12px;font-size:20px;color:#0f172a;">
                  ${userName} requested ${plan} (${amountLabel}/mo)
                </h1>
                <div style="margin:16px 0;padding:14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;color:#334155;">
                  <p style="margin:0 0 6px;"><strong>User Email:</strong> ${userEmail}</p>
                  <p style="margin:0 0 6px;"><strong>System Reference:</strong> ${referenceCode}</p>
                  <p style="margin:0 0 6px;"><strong>Bank / PayShap Proof Ref:</strong> ${bankProofRef}</p>
                  <p style="margin:0;"><strong>User ID:</strong> ${userId}</p>
                </div>
                <p style="margin:0 0 16px;font-size:13px;color:#475569;">
                  Once you confirm the PayShap / EFT deposit in your FNB app, click below or approve from your Admin Dashboard to activate ${plan} for 30 days:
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

  return NextResponse.json(
    {
      ok: true,
      request: {
        id: requestId,
        plan,
        amountZar: amountNum,
        referenceCode,
        bankProofRef,
        status: "pending",
      },
    },
    { status: 200 }
  );
}
