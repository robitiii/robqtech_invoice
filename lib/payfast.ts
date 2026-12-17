import crypto from "crypto";

export interface PayFastCheckoutResult {
  processUrl: string;
  fields: Record<string, string>;
}

function encodePayFastValue(value: string): string {
  return encodeURIComponent(value.trim()).replace(/%20/g, "+");
}

export function generatePayFastSignature(
  fields: Record<string, string>,
  passphrase?: string
): string {
  const pairs = Object.entries(fields)
    .filter(([, val]) => val !== "")
    .map(([key, val]) => `${key}=${encodePayFastValue(val)}`);

  if (passphrase && passphrase.trim() !== "") {
    pairs.push(`passphrase=${encodePayFastValue(passphrase)}`);
  }

  const paramString = pairs.join("&");
  return crypto.createHash("md5").update(paramString).digest("hex");
}

export function verifyPayFastSignature(
  params: Record<string, string>,
  passphrase?: string
): boolean {
  const receivedSig = params.signature;
  if (!receivedSig) return false;

  const pairs: string[] = [];
  for (const [key, val] of Object.entries(params)) {
    if (key === "signature" || val === "") continue;
    pairs.push(`${key}=${encodePayFastValue(val)}`);
  }

  if (passphrase && passphrase.trim() !== "") {
    pairs.push(`passphrase=${encodePayFastValue(passphrase)}`);
  }

  const expectedSig = crypto
    .createHash("md5")
    .update(pairs.join("&"))
    .digest("hex");

  return expectedSig === receivedSig;
}

export function isPayFastConfigured(): boolean {
  return Boolean(
    process.env.PAYFAST_MERCHANT_ID && process.env.PAYFAST_MERCHANT_KEY
  );
}

export function buildPayFastSubscription({
  userId,
  email,
  plan,
  amountZar,
  origin,
}: {
  userId: string;
  email?: string | null;
  plan: "STANDARD" | "PRO";
  amountZar: number;
  origin: string;
}): PayFastCheckoutResult {
  const merchantId = process.env.PAYFAST_MERCHANT_ID ?? "";
  const merchantKey = process.env.PAYFAST_MERCHANT_KEY ?? "";
  const passphrase = process.env.PAYFAST_PASSPHRASE;
  const isSandbox = process.env.PAYFAST_SANDBOX === "true";

  const billingDate = new Date().toISOString().slice(0, 10);
  const amountStr = amountZar.toFixed(2);

  // Field order matters for PayFast MD5 signature
  const fields: Record<string, string> = {
    merchant_id: merchantId,
    merchant_key: merchantKey,
    return_url: `${origin}/app?checkout=success`,
    cancel_url: `${origin}/app?checkout=cancelled`,
    notify_url: `${origin}/api/webhooks/payfast`,
    ...(email && !isSandbox ? { email_address: email } : {}),
    m_payment_id: `rqt_${plan.toLowerCase()}_${Date.now()}`,
    amount: amountStr,
    item_name:
      plan === "PRO"
        ? "RobQTech Billing Pro (Monthly)"
        : "RobQTech Billing Standard (Monthly)",
    custom_str1: userId,
    custom_str2: plan,
    subscription_type: "1",
    billing_date: billingDate,
    recurring_amount: amountStr,
    frequency: "3", // Monthly
    cycles: "0", // Until cancelled
  };

  fields.signature = generatePayFastSignature(fields, passphrase);

  return {
    processUrl: isSandbox
      ? "https://sandbox.payfast.co.za/eng/process"
      : "https://www.payfast.co.za/eng/process",
    fields,
  };
}
