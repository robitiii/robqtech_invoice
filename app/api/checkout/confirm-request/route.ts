import crypto from "node:crypto";
import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { getPlanAmountZar } from "@/lib/payfast";
import { checkRateLimit } from "@/lib/security";

/**
 * Fallback confirmation endpoint called when a user returns from PayFast
 * (?checkout=success&ref=...) and the ITN webhook has not yet upgraded their plan.
 * Queues a pending request in eft_upgrade_requests for 1-click Admin approval.
 */
export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`pf_confirm:${userId}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    ref?: string;
    plan?: string;
  };
  const ref = String(body.ref ?? "").trim();
  if (!ref) {
    return NextResponse.json(
      { error: "Missing checkout reference." },
      { status: 400 }
    );
  }

  await ensureSchema();
  const sql = getSql();

  const checkoutRows = await sql`
    SELECT payment_id, user_id, user_email, plan, amount_zar, status
    FROM payfast_checkouts
    WHERE payment_id = ${ref} AND user_id = ${userId}
    LIMIT 1
  `;

  if (checkoutRows.length === 0) {
    return NextResponse.json(
      { error: "Checkout reference not found." },
      { status: 404 }
    );
  }

  const checkout = checkoutRows[0];
  if (String(checkout.status) === "completed") {
    return NextResponse.json({ ok: true, alreadyActive: true }, { status: 200 });
  }

  // Idempotent: avoid duplicate pending rows for the same checkout ref
  const existingReq = await sql`
    SELECT id, status
    FROM eft_upgrade_requests
    WHERE reference_code = ${ref}
    LIMIT 1
  `;
  if (existingReq.length > 0) {
    return NextResponse.json({ ok: true, queued: true }, { status: 200 });
  }

  const user = await currentUser();
  const userEmail =
    String(checkout.user_email ?? "").trim() ||
    user?.primaryEmailAddress?.emailAddress ||
    user?.emailAddresses?.[0]?.emailAddress ||
    userId;
  const plan =
    String(checkout.plan).toUpperCase() === "STANDARD" ? "STANDARD" : "PRO";
  const parsedStored = Number.parseFloat(String(checkout.amount_zar ?? ""));
  const amountZar =
    Number.isFinite(parsedStored) && parsedStored > 0
      ? parsedStored
      : getPlanAmountZar(plan);

  await sql`
    INSERT INTO eft_upgrade_requests (
      id, user_id, user_email, plan, amount_zar, reference_code, bank_proof_ref, status
    )
    VALUES (
      ${crypto.randomUUID()},
      ${userId},
      ${userEmail},
      ${plan},
      ${amountZar},
      ${ref},
      'PayFast Recurring Button Checkout',
      'pending'
    )
  `;

  return NextResponse.json({ ok: true, queued: true }, { status: 200 });
}
