import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import {
  validatePayFastItnWithServer,
  verifyPayFastItnRaw,
} from "@/lib/payfast";
import { sendSubscriptionWelcomeEmail } from "@/lib/subscription-email";

/**
 * PayFast ITN (Instant Transaction Notification) webhook.
 * Verifies signature & payment_status, then upgrades the user's plan in Neon Postgres.
 */
export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const searchParams = new URLSearchParams(rawBody);
    const params: Record<string, string> = {};
    for (const [k, v] of searchParams.entries()) {
      params[k] = v;
    }

    const passphrase = process.env.PAYFAST_PASSPHRASE?.trim();
    const isSandbox = process.env.PAYFAST_SANDBOX?.trim() === "true";

    if (!verifyPayFastItnRaw(rawBody, passphrase)) {
      console.warn("PayFast ITN: Invalid signature");
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    const serverValid = await validatePayFastItnWithServer(rawBody, isSandbox);
    if (!serverValid) {
      console.warn("PayFast ITN: PayFast server validation failed");
      return NextResponse.json(
        { error: "Server validation failed" },
        { status: 400 }
      );
    }

    const expectedMerchantId = process.env.PAYFAST_MERCHANT_ID?.trim();
    if (expectedMerchantId && params.merchant_id !== expectedMerchantId) {
      console.warn("PayFast ITN: Merchant ID mismatch");
      return NextResponse.json({ error: "Invalid merchant" }, { status: 400 });
    }

    const paymentStatus = params.payment_status;
    const userId = params.custom_str1;
    const rawPlan = params.custom_str2?.toUpperCase();
    const plan = rawPlan === "STANDARD" || rawPlan === "PRO" ? rawPlan : null;

    if (!userId || !plan) {
      return NextResponse.json(
        { error: "Missing userId or plan metadata" },
        { status: 400 }
      );
    }

    const expectedAmount = plan === "PRO" ? 89.99 : 29.99;
    if (params.amount_gross) {
      const gross = Number.parseFloat(params.amount_gross);
      if (!Number.isFinite(gross) || Math.abs(gross - expectedAmount) > 0.01) {
        console.warn("PayFast ITN: Amount mismatch", {
          plan,
          gross: params.amount_gross,
        });
        return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
      }
    }

    console.info("PayFast ITN verified:", {
      paymentStatus,
      plan,
      pfPaymentId: params.pf_payment_id ?? null,
    });

    await ensureSchema();
    const sql = getSql();

    if (paymentStatus === "COMPLETE") {
      const pfPaymentId = params.pf_payment_id ?? null;
      const token = params.token ?? null;
      const buyerEmail = params.email_address ?? null;
      const nextBillingIso = new Date(Date.now() + 30 * 86400000).toISOString();

      await sql`
        INSERT INTO subscriptions (
          user_id, user_email, plan, status, gateway_customer_id, gateway_subscription_code, current_period_end, updated_at
        )
        VALUES (
          ${userId}, ${buyerEmail}, ${plan}, 'active', ${pfPaymentId}, ${token}, ${nextBillingIso}::timestamptz, NOW()
        )
        ON CONFLICT (user_id)
        DO UPDATE SET
          user_email = COALESCE(EXCLUDED.user_email, subscriptions.user_email),
          plan = EXCLUDED.plan,
          status = 'active',
          gateway_customer_id = EXCLUDED.gateway_customer_id,
          gateway_subscription_code = COALESCE(EXCLUDED.gateway_subscription_code, subscriptions.gateway_subscription_code),
          current_period_end = EXCLUDED.current_period_end,
          updated_at = NOW()
      `;

      if (buyerEmail) {
        await sendSubscriptionWelcomeEmail({
          toEmail: buyerEmail,
          planLabel: plan === "PRO" ? "Pro (R89.99/mo)" : "Standard (R29.99/mo)",
          endDateIso: nextBillingIso,
          isTrial: false,
          origin: req.nextUrl.origin,
        });
      }
    } else if (paymentStatus === "CANCELLED") {
      await sql`
        UPDATE subscriptions
        SET status = 'canceled', updated_at = NOW()
        WHERE user_id = ${userId}
      `;
    }

    return new NextResponse("OK", { status: 200 });
  } catch (err) {
    console.error("POST /api/webhooks/payfast error:", err);
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }
}
