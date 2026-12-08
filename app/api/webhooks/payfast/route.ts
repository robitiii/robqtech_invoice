import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { verifyPayFastSignature } from "@/lib/payfast";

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

    const passphrase = process.env.PAYFAST_PASSPHRASE;
    if (!verifyPayFastSignature(params, passphrase)) {
      console.warn("PayFast ITN: Invalid signature");
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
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

    await ensureSchema();
    const sql = getSql();

    if (paymentStatus === "COMPLETE") {
      const pfPaymentId = params.pf_payment_id ?? null;
      const token = params.token ?? null;

      await sql`
        INSERT INTO subscriptions (
          user_id, plan, status, gateway_customer_id, gateway_subscription_code, updated_at
        )
        VALUES (
          ${userId}, ${plan}, 'active', ${pfPaymentId}, ${token}, NOW()
        )
        ON CONFLICT (user_id)
        DO UPDATE SET
          plan = EXCLUDED.plan,
          status = 'active',
          gateway_customer_id = EXCLUDED.gateway_customer_id,
          gateway_subscription_code = COALESCE(EXCLUDED.gateway_subscription_code, subscriptions.gateway_subscription_code),
          updated_at = NOW()
      `;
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
