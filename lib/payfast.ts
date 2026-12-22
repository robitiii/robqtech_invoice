import crypto from "crypto";

export type PayFastCheckoutMode = "custom" | "paynow";

export interface PayFastCheckoutResult {
  processUrl: string;
  fields: Record<string, string>;
  paymentId: string;
  checkoutMode: PayFastCheckoutMode;
}

export function getPayFastCheckoutMode(): PayFastCheckoutMode {
  return process.env.PAYFAST_CHECKOUT_MODE?.trim().toLowerCase() === "paynow"
    ? "paynow"
    : "custom";
}

/**
 * Single source of truth for plan prices.
 * Allows overriding PRO price via PAYFAST_TEST_PRO_AMOUNT_ZAR strictly outside Production
 * (VERCEL_ENV !== "production") for safe live Beta checkout testing.
 */
export function getPlanAmountZar(plan: "STANDARD" | "PRO"): number {
  if (plan === "PRO" && process.env.VERCEL_ENV !== "production") {
    const raw = process.env.PAYFAST_TEST_PRO_AMOUNT_ZAR?.trim() ?? "";
    const parsed = Number.parseFloat(raw);
    if (Number.isFinite(parsed) && parsed >= 5 && parsed <= 89.99) {
      return Number(parsed.toFixed(2));
    }
  }
  return plan === "STANDARD" ? 29.99 : 89.99;
}

function encodePayFastValue(value: string): string {
  return encodeURIComponent(value.trim())
    .replace(/%20/g, "+")
    .replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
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

export function verifyPayFastItnRaw(
  rawBody: string,
  passphrase?: string
): boolean {
  if (!rawBody) return false;

  const rawPairs = rawBody.split("&").filter(Boolean);
  let receivedSig = "";
  const allPairs: string[] = [];
  const nonEmptyPairs: string[] = [];

  for (const pair of rawPairs) {
    const eqIdx = pair.indexOf("=");
    if (eqIdx === -1) continue;
    const key = pair.slice(0, eqIdx);
    const val = pair.slice(eqIdx + 1);
    if (key === "signature") {
      receivedSig = decodeURIComponent(val).trim().toLowerCase();
      continue;
    }
    allPairs.push(pair);
    if (val !== "") {
      nonEmptyPairs.push(pair);
    }
  }

  if (!receivedSig) return false;

  const trimmedPass = passphrase?.trim() ?? "";
  const passSuffix = trimmedPass
    ? `&passphrase=${encodePayFastValue(trimmedPass)}`
    : "";

  const candidates = [
    allPairs.join("&") + passSuffix,
    nonEmptyPairs.join("&") + passSuffix,
  ];

  return candidates.some(
    (str) => crypto.createHash("md5").update(str).digest("hex") === receivedSig
  );
}

export async function validatePayFastItnWithServer(
  rawBody: string,
  isSandbox: boolean
): Promise<boolean> {
  const url = isSandbox
    ? "https://sandbox.payfast.co.za/eng/query/validate"
    : "https://www.payfast.co.za/eng/query/validate";

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: rawBody,
    });
    if (!res.ok) return false;
    const text = (await res.text()).trim();
    return text === "VALID";
  } catch (err) {
    console.warn("PayFast server validation request error:", err);
    return false;
  }
}

export function isPayFastConfigured(): boolean {
  const merchantId = process.env.PAYFAST_MERCHANT_ID?.trim();
  if (!merchantId) return false;
  if (getPayFastCheckoutMode() === "paynow") return true;
  const merchantKey = process.env.PAYFAST_MERCHANT_KEY?.trim();
  return Boolean(merchantKey);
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
  const merchantId = process.env.PAYFAST_MERCHANT_ID?.trim() ?? "";
  const merchantKey = process.env.PAYFAST_MERCHANT_KEY?.trim() ?? "";
  const passphrase = process.env.PAYFAST_PASSPHRASE?.trim();
  const isSandbox = process.env.PAYFAST_SANDBOX?.trim() === "true";
  const checkoutMode = getPayFastCheckoutMode();

  const billingDate = new Date().toISOString().slice(0, 10);
  const amountStr = amountZar.toFixed(2);
  const paymentId = `rqt_${plan.toLowerCase()}_${Date.now()}_${crypto
    .randomBytes(3)
    .toString("hex")}`;
  const returnUrl = `${origin}/app?checkout=success&plan=${plan}&ref=${encodeURIComponent(
    paymentId
  )}`;
  const itemName =
    plan === "PRO"
      ? "RobQTech Billing Pro (Monthly)"
      : "RobQTech Billing Standard (Monthly)";

  if (checkoutMode === "paynow") {
    const fields: Record<string, string> = {
      cmd: "_paynow",
      receiver: merchantId,
      return_url: returnUrl,
      cancel_url: `${origin}/app?checkout=cancelled`,
      notify_url: `${origin}/api/webhooks/payfast`,
      ...(email && !isSandbox ? { email_address: email } : {}),
      m_payment_id: paymentId,
      amount: amountStr,
      item_name: itemName,
      custom_str1: userId,
      custom_str2: plan,
      subscription_type: "1",
      billing_date: billingDate,
      recurring_amount: amountStr,
      frequency: "3", // Monthly
      cycles: "0", // Until cancelled
      subscription_notify_email: "true",
      subscription_notify_webhook: "true",
      subscription_notify_buyer: "true",
    };

    return {
      processUrl: isSandbox
        ? "https://sandbox.payfast.co.za/eng/process"
        : "https://payment.payfast.io/eng/process",
      fields,
      paymentId,
      checkoutMode,
    };
  }

  // Field order matters for PayFast MD5 signature (Custom Integration)
  const fields: Record<string, string> = {
    merchant_id: merchantId,
    merchant_key: merchantKey,
    return_url: returnUrl,
    cancel_url: `${origin}/app?checkout=cancelled`,
    notify_url: `${origin}/api/webhooks/payfast`,
    ...(email && !isSandbox ? { email_address: email } : {}),
    m_payment_id: paymentId,
    amount: amountStr,
    item_name: itemName,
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
    paymentId,
    checkoutMode,
  };
}

/**
 * Cancels an active recurring subscription on PayFast via its subscription token.
 */
export async function cancelPayFastSubscription(
  token: string
): Promise<{ ok: boolean; status: number; message?: string }> {
  const merchantId = process.env.PAYFAST_MERCHANT_ID?.trim() ?? "";
  const passphrase = process.env.PAYFAST_PASSPHRASE?.trim() ?? "";
  const isSandbox = process.env.PAYFAST_SANDBOX?.trim() === "true";

  if (!merchantId || !token.trim()) {
    return { ok: false, status: 400, message: "Missing merchantId or token" };
  }

  const timestamp = new Date().toISOString().split(".")[0] + "+00:00";
  const headersData: Record<string, string> = {
    "merchant-id": merchantId,
    version: "v1",
    timestamp,
  };

  const payloadToSign: Record<string, string> = {
    ...headersData,
    ...(isSandbox ? { testing: "true" } : {}),
    ...(passphrase ? { passphrase } : {}),
  };

  const queryString = Object.keys(payloadToSign)
    .sort()
    .map((k) => `${k}=${encodePayFastValue(payloadToSign[k])}`)
    .join("&");

  const signature = crypto.createHash("md5").update(queryString).digest("hex");
  const url = `https://api.payfast.co.za/subscriptions/${encodeURIComponent(
    token.trim()
  )}/cancel${isSandbox ? "?testing=true" : ""}`;

  const res = await fetch(url, {
    method: "PUT",
    headers: {
      ...headersData,
      signature,
      "Content-Type": "application/json",
    },
  });

  return { ok: res.ok, status: res.status };
}
