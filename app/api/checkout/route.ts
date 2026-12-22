import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import {
  buildPayFastSubscription,
  getPlanAmountZar,
  isPayFastConfigured,
} from "@/lib/payfast";

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        {
          ok: false,
          code: "AUTH_REQUIRED",
          message: "Please sign in first so we can link your subscription to your account.",
        },
        { status: 401 }
      );
    }

    const body = (await req.json()) as {
      plan?: string;
      amountZar?: number;
    };

    const targetPlan: "STANDARD" | "PRO" =
      body.plan === "STANDARD_MONTHLY" ? "STANDARD" : "PRO";
    const amountZar = getPlanAmountZar(targetPlan);

    if (!isPayFastConfigured()) {
      return NextResponse.json(
        {
          ok: false,
          code: "PAYFAST_NOT_CONFIGURED",
          message:
            "PayFast checkout is not configured yet. Add PAYFAST_MERCHANT_ID (and PAYFAST_MERCHANT_KEY for custom mode) to enable payments.",
        },
        { status: 503 }
      );
    }

    const user = await currentUser();
    const email = user?.emailAddresses?.[0]?.emailAddress ?? null;

    const checkout = buildPayFastSubscription({
      userId,
      email,
      plan: targetPlan,
      amountZar,
      origin: req.nextUrl.origin,
    });

    try {
      await ensureSchema();
      const sql = getSql();
      await sql`
        INSERT INTO payfast_checkouts (
          payment_id, user_id, user_email, plan, amount_zar, checkout_mode, status
        )
        VALUES (
          ${checkout.paymentId},
          ${userId},
          ${email ?? ""},
          ${targetPlan},
          ${amountZar},
          ${checkout.checkoutMode},
          'initiated'
        )
      `;
    } catch (dbErr) {
      console.warn("POST /api/checkout: failed to log checkout attempt:", dbErr);
    }

    return NextResponse.json(
      {
        ok: true,
        mode: "payfast",
        checkoutMode: checkout.checkoutMode,
        paymentId: checkout.paymentId,
        processUrl: checkout.processUrl,
        fields: checkout.fields,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("POST /api/checkout error:", err);
    return NextResponse.json(
      { ok: false, message: "Invalid checkout request payload." },
      { status: 400 }
    );
  }
}
