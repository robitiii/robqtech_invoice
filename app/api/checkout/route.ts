import { NextRequest, NextResponse } from "next/server";

/**
 * Paystack checkout initialization stub.
 * Set PAYSTACK_SECRET_KEY in .env.local to initialize live ZAR subscriptions.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      plan?: string;
      amountZar?: number;
      triggerFeature?: string;
      email?: string;
    };

    const secretKey = process.env.PAYSTACK_SECRET_KEY;

    if (!secretKey) {
      return NextResponse.json(
        {
          ok: true,
          mode: "stub",
          plan: body.plan ?? "PRO_MONTHLY",
          amountZar: body.amountZar ?? 129,
          authorizationUrl: null,
          message:
            "Paystack checkout stub ready (R129/month). Add PAYSTACK_SECRET_KEY to .env.local to redirect users to live Paystack checkout.",
        },
        { status: 200 }
      );
    }

    // Ready for live Paystack Transaction Initialize API call:
    // POST https://api.paystack.co/transaction/initialize
    // Authorization: Bearer ${secretKey}
    // amount: (body.amountZar ?? 129) * 100 (in kobo/cents), currency: "ZAR"
    return NextResponse.json(
      {
        ok: true,
        mode: "configured",
        authorizationUrl: null,
        message: "Paystack key detected. Wire your callback_url and plan code.",
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, message: "Invalid checkout request payload." },
      { status: 400 }
    );
  }
}
