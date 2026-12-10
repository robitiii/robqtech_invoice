import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { buildPayFastSubscription, isPayFastConfigured } from "@/lib/payfast";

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
    const amountZar = targetPlan === "STANDARD" ? 29.99 : 89.99;

    if (!isPayFastConfigured()) {
      return NextResponse.json(
        {
          ok: true,
          mode: "stub",
          plan: targetPlan,
          amountZar,
          message: `PayFast ${targetPlan} (R${amountZar}/mo) checkout is wired and ready. Add PAYFAST_MERCHANT_ID, PAYFAST_MERCHANT_KEY, and PAYFAST_PASSPHRASE to Vercel Environment Variables once your 2FA is recovered.`,
        },
        { status: 200 }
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

    return NextResponse.json(
      {
        ok: true,
        mode: "payfast",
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
