import { clerkClient } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import {
  getPayFastCheckoutMode,
  getPlanAmountZar,
  validatePayFastItnWithServer,
  verifyPayFastItnRaw,
} from "@/lib/payfast";
import { recomputeInvoicePaymentState } from "@/lib/payment-ledger";
import { sendSubscriptionWelcomeEmail } from "@/lib/subscription-email";

/**
 * PayFast ITN (Instant Transaction Notification) webhook.
 * Supports both signed Custom Integration and Recurring Payment Button (cmd=_paynow) ITNs.
 * Always validates with PayFast's /eng/query/validate endpoint, merchant_id, and exact ZAR amount.
 */
export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const searchParams = new URLSearchParams(rawBody);
    const params: Record<string, string> = {};
    for (const [k, v] of searchParams.entries()) {
      params[k] = v;
    }

    // Sanitized diagnostic logging (no secrets)
    console.info("PayFast ITN received:", {
      keys: Object.keys(params),
      paymentStatus: params.payment_status ?? null,
      hasCustomStr1: Boolean(params.custom_str1),
      hasMPaymentId: Boolean(params.m_payment_id),
      amountGross: params.amount_gross ?? null,
    });

    const passphrase = process.env.PAYFAST_PASSPHRASE?.trim();
    const isSandbox = process.env.PAYFAST_SANDBOX?.trim() === "true";
    const checkoutMode = getPayFastCheckoutMode();

    const sigValid =
      verifyPayFastItnRaw(rawBody, passphrase) ||
      (checkoutMode === "paynow" && verifyPayFastItnRaw(rawBody, ""));

    if (!sigValid) {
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

    await ensureSchema();
    const sql = getSql();

    const paymentId = params.m_payment_id?.trim() || null;
    const buyerEmail = params.email_address?.trim() || null;
    const paymentStatus = params.payment_status;

    // Additive branch: client invoice payment ITN (custom_str3 === "INVOICE_PAYMENT")
    // Leaves RobQTech subscription ITN handling below completely untouched.
    if (params.custom_str3 === "INVOICE_PAYMENT" && paymentId) {
      const invRows = await sql`
        SELECT id, user_id, total_cents, amount_paid_cents
        FROM invoices
        WHERE id = ${paymentId}
        LIMIT 1
      `;
      if (invRows.length === 0) {
        return NextResponse.json({ error: "Invoice not found" }, { status: 400 });
      }
      const invRow = invRows[0];
      const ownerId = String(invRow.user_id);
      const grossNum = params.amount_gross
        ? Number.parseFloat(params.amount_gross)
        : Number.NaN;
      if (!Number.isFinite(grossNum) || grossNum <= 0) {
        return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
      }
      const amountCents = Math.round(grossNum * 100);
      if (paymentStatus === "COMPLETE") {
        const pfRef = (params.pf_payment_id ?? paymentId).slice(0, 120);
        const dupRows = await sql`
          SELECT id FROM invoice_payments
          WHERE invoice_id = ${paymentId} AND method = 'payfast' AND reference = ${pfRef}
          LIMIT 1
        `;
        if (dupRows.length === 0) {
          await sql`
            INSERT INTO invoice_payments (
              id, user_id, invoice_id, amount_cents, method, status, reference, note, paid_at, verified_at
            )
            VALUES (
              ${`pay_${crypto.randomUUID().slice(0, 16)}`},
              ${ownerId}, ${paymentId}, ${amountCents}, 'payfast', 'cleared',
              ${pfRef}, 'Verified via PayFast ITN', NOW(), NOW()
            )
          `;
        }
        await recomputeInvoicePaymentState(paymentId, ownerId);
      }
      return new NextResponse("OK", { status: 200 });
    }

    let checkoutRow: {
      user_id: string;
      user_email: string;
      plan: string;
    } | null = null;

    if (paymentId) {
      const rows = await sql`
        SELECT user_id, user_email, plan
        FROM payfast_checkouts
        WHERE payment_id = ${paymentId}
        LIMIT 1
      `;
      if (rows.length > 0) {
        checkoutRow = {
          user_id: String(rows[0].user_id),
          user_email: String(rows[0].user_email ?? ""),
          plan: String(rows[0].plan).toUpperCase(),
        };
      }
    }

    // Resolve plan: custom_str2 -> payfast_checkouts -> exact amount_gross
    const proAmount = getPlanAmountZar("PRO");
    const standardAmount = getPlanAmountZar("STANDARD");
    const gross = params.amount_gross
      ? Number.parseFloat(params.amount_gross)
      : Number.NaN;
    let plan: "STANDARD" | "PRO" | null = null;
    const rawCustomPlan = params.custom_str2?.trim().toUpperCase();
    if (rawCustomPlan === "STANDARD" || rawCustomPlan === "PRO") {
      plan = rawCustomPlan;
    } else if (checkoutRow?.plan === "STANDARD" || checkoutRow?.plan === "PRO") {
      plan = checkoutRow.plan;
    } else if (Number.isFinite(gross)) {
      if (Math.abs(gross - proAmount) <= 0.01) plan = "PRO";
      else if (Math.abs(gross - standardAmount) <= 0.01) plan = "STANDARD";
    }

    // Resolve userId: custom_str1 -> payfast_checkouts(m_payment_id) -> latest checkout by email+plan (24h) -> Clerk lookup
    let userId = params.custom_str1?.trim() || checkoutRow?.user_id || null;
    if (!userId && buyerEmail && plan) {
      const emailRows = await sql`
        SELECT user_id
        FROM payfast_checkouts
        WHERE LOWER(user_email) = LOWER(${buyerEmail})
          AND plan = ${plan}
          AND created_at > NOW() - INTERVAL '24 hours'
        ORDER BY created_at DESC
        LIMIT 1
      `;
      if (emailRows.length > 0) {
        userId = String(emailRows[0].user_id);
      }
    }

    if (!userId && buyerEmail) {
      try {
        const client = await clerkClient();
        const list = await client.users.getUserList({
          emailAddress: [buyerEmail],
          limit: 1,
        });
        if (list.data[0]?.id) {
          userId = list.data[0].id;
        }
      } catch (clerkErr) {
        console.warn("PayFast ITN: Clerk user lookup failed:", clerkErr);
      }
    }

    if (!userId || !plan) {
      console.warn("PayFast ITN: Missing userId or plan metadata", {
        hasUserId: Boolean(userId),
        plan,
      });
      return NextResponse.json(
        { error: "Missing userId or plan metadata" },
        { status: 400 }
      );
    }

    // Strict price guard (mandatory — protects unsigned cmd=_paynow forms from amount tampering)
    const expectedAmount = getPlanAmountZar(plan);
    if (!Number.isFinite(gross) || Math.abs(gross - expectedAmount) > 0.01) {
      console.warn("PayFast ITN: Amount mismatch", {
        plan,
        gross: params.amount_gross ?? null,
      });
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
    }

    console.info("PayFast ITN verified:", {
      paymentStatus,
      plan,
      pfPaymentId: params.pf_payment_id ?? null,
      hasPaymentId: Boolean(paymentId),
    });

    if (paymentStatus === "COMPLETE") {
      const pfPaymentId = params.pf_payment_id ?? null;
      const token = params.token ?? null;
      const resolvedEmail = buyerEmail || checkoutRow?.user_email || null;
      const nextBillingIso = new Date(Date.now() + 30 * 86400000).toISOString();

      await sql`
        INSERT INTO subscriptions (
          user_id, user_email, plan, status, gateway_customer_id, gateway_subscription_code, current_period_end, updated_at
        )
        VALUES (
          ${userId}, ${resolvedEmail}, ${plan}, 'active', ${pfPaymentId}, ${token}, ${nextBillingIso}::timestamptz, NOW()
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

      if (paymentId) {
        await sql`
          UPDATE payfast_checkouts
          SET status = 'completed', pf_payment_id = ${pfPaymentId}, completed_at = NOW()
          WHERE payment_id = ${paymentId}
        `.catch(() => {});

        await sql`
          UPDATE eft_upgrade_requests
          SET status = 'approved', reviewed_at = NOW()
          WHERE reference_code = ${paymentId} AND status = 'pending'
        `.catch(() => {});
      }

      if (resolvedEmail) {
        await sendSubscriptionWelcomeEmail({
          toEmail: resolvedEmail,
          planLabel:
            plan === "PRO"
              ? `Pro (R${expectedAmount.toFixed(2)}/mo)`
              : `Standard (R${expectedAmount.toFixed(2)}/mo)`,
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
