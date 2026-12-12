"use client";

import React, { Suspense, useState } from "react";
import { Show, SignInButton } from "@clerk/nextjs";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  CreditCard,
  Crown,
  FileText,
  Loader2,
  Lock,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { ProFeatureKey, UserEntitlements, UserPlan } from "@/types/invoice";

interface ProModalProps {
  isOpen: boolean;
  featureKey: ProFeatureKey | null;
  currentPlan?: UserPlan;
  hasUsedTrial?: boolean;
  isTrialing?: boolean;
  trialDaysLeft?: number;
  onTrialStarted?: (entitlements: UserEntitlements) => void;
  onClose: () => void;
}

const FEATURE_COPY: Record<
  ProFeatureKey,
  { title: string; subtitle: string; recommended: "STANDARD" | "PRO" }
> = {
  REMOVE_BRANDING: {
    title: "Remove RobQTech Branding",
    subtitle:
      "Send clean, white-label Tax Invoices and Quotes with zero footer attribution (Standard & Pro).",
    recommended: "STANDARD",
  },
  CLIENT_DIRECTORY: {
    title: "Save to Client Directory",
    subtitle:
      "Store unlimited South African & international clients with VAT numbers and instant autofill (Standard & Pro).",
    recommended: "STANDARD",
  },
  INVOICE_LIMIT: {
    title: "Unlimited Cloud-Saved Invoices",
    subtitle:
      "Free accounts include up to 5 cloud-saved documents. Upgrade to Standard or Pro for unlimited cloud storage.",
    recommended: "STANDARD",
  },
  PAY_NOW_LINK: {
    title: "Embed 'Pay Now' Link on Invoices",
    subtitle:
      "Get paid faster by embedding an instant 'Pay Now' button on your hosted invoice and client email (Pro).",
    recommended: "PRO",
  },
  SEND_TO_CLIENT: {
    title: "Direct-to-Client Invoice Delivery",
    subtitle:
      "Send invoices directly to your client's inbox with a hosted payment page, pending status, and Pay Now link (Pro).",
    recommended: "PRO",
  },
  CLOUD_SYNC: {
    title: "Cloud Sync Across Devices",
    subtitle:
      "Sign in to sync your Business Profile and EFT details for free, or upgrade for unlimited invoices & client delivery.",
    recommended: "STANDARD",
  },
  UPGRADE_CTA: {
    title: "Start free. Upgrade only when it pays for itself.",
    subtitle:
      "Start free with Business Profile sync, or upgrade to Standard or Pro as your business grows.",
    recommended: "PRO",
  },
};

const FREE_FEATURES = [
  "Unlimited A4 PDF & WhatsApp exports",
  "Quotations, Invoices & 15% SARS VAT",
  "Business Profile & EFT/PayShap sync",
  "Up to 5 cloud-saved documents",
];

const STANDARD_FEATURES = [
  "Unlimited cloud-saved quotes & invoices",
  "Client Directory & Intake Links",
  "1-Click Quote to Invoice conversion",
  "Remove RobQTech branding footer",
];

const PRO_FEATURES = [
  "Everything in Standard",
  "Automated email delivery & hosted payment links",
  "Daily automated overdue follow-up emails",
  "Embedded Pay Now links & Custom Domain",
  "External Platform REST API Keys",
];

export function ProModal({
  isOpen,
  featureKey,
  currentPlan = "FREE",
  hasUsedTrial = false,
  isTrialing = false,
  trialDaysLeft = 0,
  onTrialStarted,
  onClose,
}: ProModalProps) {
  const [loadingPlan, setLoadingPlan] = useState<"STANDARD" | "PRO" | null>(
    null
  );
  const [loadingTrial, setLoadingTrial] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [payshapPlan, setPayshapPlan] = useState<"STANDARD" | "PRO" | null>(
    null
  );
  const [payshapCode, setPayshapCode] = useState("");
  const [payshapInputRef, setPayshapInputRef] = useState("");
  const [payshapSubmitting, setPayshapSubmitting] = useState(false);
  const [payshapPending, setPayshapPending] = useState<{
    plan: string;
    amountZar: number;
    referenceCode: string;
    bankProofRef: string;
  } | null>(null);
  const [payshapCopied, setPayshapCopied] = useState(false);

  if (!isOpen) return null;

  const copy = FEATURE_COPY[featureKey ?? "UPGRADE_CTA"];

  async function handleStartTrial() {
    setLoadingTrial(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/trial", { method: "POST" });
      const data = (await res.json()) as {
        ok?: boolean;
        entitlements?: UserEntitlements;
        error?: string;
      };
      if (res.status === 401) {
        setFeedback(
          "Sign in first using the button below to activate your 7-day free trial."
        );
        return;
      }
      if (!res.ok || !data.entitlements) {
        setFeedback(data.error ?? "Unable to start free trial.");
        return;
      }
      onTrialStarted?.(data.entitlements);
    } catch {
      setFeedback("Unable to start trial right now. Please try again.");
    } finally {
      setLoadingTrial(false);
    }
  }

  async function handleCheckout(targetPlan: "STANDARD" | "PRO") {
    setLoadingPlan(targetPlan);
    setFeedback(null);
    const amountZar = targetPlan === "STANDARD" ? 29.99 : 89.99;
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: `${targetPlan}_MONTHLY`,
          amountZar,
          triggerFeature: featureKey ?? "UPGRADE_CTA",
        }),
      });
      const data = (await res.json()) as {
        mode?: string;
        processUrl?: string;
        fields?: Record<string, string>;
        message?: string;
      };
      if (res.status === 401) {
        setFeedback(
          "Sign in first using the button below to upgrade your account."
        );
        return;
      }
      if (data.mode === "payfast" && data.processUrl && data.fields) {
        const form = document.createElement("form");
        form.method = "POST";
        form.action = data.processUrl;
        for (const [key, val] of Object.entries(data.fields)) {
          const input = document.createElement("input");
          input.type = "hidden";
          input.name = key;
          input.value = val;
          form.appendChild(input);
        }
        document.body.appendChild(form);
        form.submit();
        return;
      }
      if (data.mode === "payshap" || data.mode === "stub") {
        const refRes = await fetch(
          `/api/subscription/eft-request?plan=${targetPlan}`
        );
        if (refRes.ok) {
          const refData = (await refRes.json()) as {
            referenceCode?: string;
            pendingRequest?: {
              plan: string;
              amountZar: number;
              referenceCode: string;
              bankProofRef: string;
            } | null;
          };
          const code = refData.referenceCode ?? "";
          setPayshapCode(code);
          setPayshapInputRef(code);
          setPayshapPending(refData.pendingRequest ?? null);
        }
        setPayshapPlan(targetPlan);
        return;
      }
      setFeedback(
        data.message ??
          `Selected ${targetPlan} (R${amountZar}/mo). Complete PayShap payment to activate.`
      );
    } catch {
      setFeedback("Unable to reach checkout endpoint. Please try again.");
    } finally {
      setLoadingPlan(null);
    }
  }

  async function handleSubmitPayshap(e: React.FormEvent) {
    e.preventDefault();
    if (!payshapPlan) return;
    const trimmed = payshapInputRef.trim();
    if (!trimmed) {
      setFeedback(
        "Please enter your bank or PayShap payment reference before submitting."
      );
      return;
    }
    setPayshapSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/subscription/eft-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: payshapPlan,
          referenceCode: payshapCode,
          bankProofRef: trimmed,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        request?: {
          plan: string;
          amountZar: number;
          referenceCode: string;
          bankProofRef: string;
        };
      };
      if (!res.ok || !data.ok || !data.request) {
        setFeedback(
          data.error ??
            "Unable to submit payment confirmation. Please WhatsApp or call +27 79 174 0427."
        );
        return;
      }
      setPayshapPending(data.request);
    } finally {
      setPayshapSubmitting(false);
    }
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-modal-title"
    >
      <div className="relative my-auto w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Top Header */}
        <div className="border-b border-slate-100 bg-slate-50/80 px-6 py-5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close plans modal"
            className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-100/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#0369a1]">
            <Lock className="h-3 w-3" />
            <span>Simple ZAR Pricing</span>
          </div>
          <h2
            id="pro-modal-title"
            className="mt-2.5 text-xl font-bold tracking-tight text-slate-900"
          >
            {copy.title}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{copy.subtitle}</p>
        </div>

        {/* 3-Tier Plan Comparison or Embedded PayShap Checkout */}
        {payshapPlan ? (
          <div className="p-6 space-y-4">
            <button
              type="button"
              onClick={() => {
                setPayshapPlan(null);
                setFeedback(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Plans</span>
            </button>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Pay via PayShap / Instant EFT — {payshapPlan}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Send{" "}
                    <strong>
                      {payshapPlan === "STANDARD" ? "R29.99" : "R89.99"}
                    </strong>{" "}
                    using your banking app, then click confirm below for
                    activation.
                  </p>
                </div>
                <span className="rounded-full bg-[#3b82f6] px-3 py-1 text-xs font-bold text-white">
                  {payshapPlan === "STANDARD" ? "R29.99/mo" : "R89.99/mo"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs">
                <div>
                  <p className="text-[11px] text-slate-500">PayShap Account</p>
                  <p className="font-bold text-slate-900">RobQTech Solutions</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">PayShap ID</p>
                  <p className="font-mono font-bold text-slate-900">
                    0746543765@fnb
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Amount Due</p>
                  <p className="font-bold text-[#065f46]">
                    {payshapPlan === "STANDARD" ? "R29.99" : "R89.99"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">
                    Unique Payment Reference
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[#1d4ed8]">
                      {payshapCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(payshapCode);
                        setPayshapCopied(true);
                        setTimeout(() => setPayshapCopied(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Copy className="h-3 w-3" />
                      <span>{payshapCopied ? "Copied!" : "Copy"}</span>
                    </button>
                  </div>
                </div>
              </div>

              {payshapPending ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold">
                      Payment Pending Verification ({payshapPending.plan}{" "}
                      &bull; R{payshapPending.amountZar.toFixed(2)})
                    </span>
                    <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                      Pending Review
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-900">
                    Reference: <strong>{payshapPending.referenceCode}</strong>{" "}
                    &bull; Submitted Proof:{" "}
                    <strong>{payshapPending.bankProofRef}</strong>
                  </p>
                  <p className="text-[11px] text-amber-900">
                    For immediate activation if email takes time, WhatsApp your
                    POP or call{" "}
                    <a
                      href={`https://wa.me/27791740427?text=${encodeURIComponent(
                        `Hi RobQTech, please verify my PayShap payment for ${payshapPending.plan}. System Ref: ${payshapPending.referenceCode}, Bank Ref: ${payshapPending.bankProofRef}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-[#065f46] underline"
                    >
                      <MessageCircle className="h-3 w-3" />
                      +27 79 174 0427 &rarr;
                    </a>
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmitPayshap}
                  className="flex flex-wrap items-center gap-2"
                >
                  <input
                    type="text"
                    required
                    placeholder="Payment reference used *"
                    value={payshapInputRef}
                    onChange={(e) => setPayshapInputRef(e.target.value)}
                    className="flex-1 min-w-[200px] rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-xs font-semibold text-slate-900 focus:border-[#3b82f6] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={payshapSubmitting}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#065f46] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#047857] disabled:opacity-60"
                  >
                    {payshapSubmitting && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    <span>
                      {payshapSubmitting
                        ? "Submitting..."
                        : `I've Paid (${
                            payshapPlan === "STANDARD" ? "R29.99" : "R89.99"
                          }) — Activate`}
                    </span>
                  </button>
                </form>
              )}
            </div>
          </div>
        ) : (
          <div className="grid gap-5 p-6 md:grid-cols-3">
          {/* Tier 1: Free */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                  <FileText className="h-4 w-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Free</h3>
              </div>
              <div className="mt-4">
                <span className="text-3xl font-extrabold tracking-tight text-slate-900">
                  R0
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                For solo freelancers &amp; trades getting started
              </p>
              <ul className="mt-5 space-y-2.5">
                {FREE_FEATURES.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-xs text-slate-600"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6">
              <span className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-700">
                {currentPlan === "FREE" ? "Current Plan" : "Included"}
              </span>
            </div>
          </div>

          {/* Tier 2: Standard */}
          <div className="relative flex flex-col justify-between rounded-2xl border-2 border-[#3b82f6] bg-white p-5">
            {copy.recommended === "STANDARD" && (
              <span className="absolute -top-3 right-5 rounded-full bg-[#3b82f6] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                Recommended
              </span>
            )}
            <div>
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-[#0284c7]">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Standard</h3>
              </div>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold tracking-tight text-[#1d4ed8]">
                  R29.99
                </span>
                <span className="text-xs text-slate-500">/mo</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                White-label PDFs, quotes &amp; client directory
              </p>
              <ul className="mt-5 space-y-2.5">
                {STANDARD_FEATURES.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-xs font-medium text-slate-700"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0284c7]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6">
              <button
                type="button"
                onClick={() => handleCheckout("STANDARD")}
                disabled={loadingPlan !== null || currentPlan === "STANDARD"}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0284c7] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#0369a1] disabled:opacity-60"
              >
                {loadingPlan === "STANDARD" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CreditCard className="h-3.5 w-3.5" />
                )}
                <span>
                  {currentPlan === "STANDARD"
                    ? "Current Plan"
                    : "Choose Standard — R29.99/mo"}
                </span>
              </button>
            </div>
          </div>

          {/* Tier 3: Pro (Dark Navy Card) */}
          <div className="relative flex flex-col justify-between rounded-2xl bg-[#0b1120] p-5 text-white shadow-xl">
            <span className="absolute -top-3 right-5 rounded-full bg-[#3b82f6] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs">
              {currentPlan === "PRO" && !isTrialing
                ? "Active Plan"
                : "7-Day Free Trial"}
            </span>
            <div>
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-[#60a5fa]">
                  <Crown className="h-4 w-4" />
                </div>
                <h3 className="text-base font-bold text-white">Pro</h3>
              </div>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold tracking-tight text-white">
                  R89.99
                </span>
                <span className="text-xs text-slate-400">/mo</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Full automation &amp; receivables tracking
              </p>
              <ul className="mt-5 space-y-2.5">
                {PRO_FEATURES.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-xs text-slate-200"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#60a5fa]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 space-y-2">
              {!hasUsedTrial && currentPlan === "FREE" && (
                <button
                  type="button"
                  onClick={handleStartTrial}
                  disabled={loadingTrial}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#3b82f6] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#2563eb] disabled:opacity-60"
                >
                  {loadingTrial ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>Start 7-Day Free Trial (No Card)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleCheckout("PRO")}
                disabled={
                  loadingPlan !== null ||
                  (currentPlan === "PRO" && !isTrialing)
                }
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition disabled:opacity-60 ${
                  !hasUsedTrial && currentPlan === "FREE"
                    ? "border border-white/20 bg-white/10 text-white hover:bg-white/15"
                    : "bg-[#3b82f6] text-white shadow-sm hover:bg-[#2563eb]"
                }`}
              >
                {loadingPlan === "PRO" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ArrowRight className="h-3.5 w-3.5" />
                )}
                <span>
                  {currentPlan === "PRO" && isTrialing
                    ? `Trial Active (${trialDaysLeft}d left) — Subscribe R89.99/mo`
                    : currentPlan === "PRO"
                      ? "Current Plan"
                      : "Subscribe Pro — R89.99/mo"}
                </span>
              </button>
            </div>
          </div>
          </div>
        )}

        {/* Feedback Banner */}
        {feedback && (
          <div className="mx-6 mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            {feedback}
          </div>
        )}

        {/* Bottom Auth Bar */}
        <div className="flex flex-col gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <Suspense fallback={null}>
            <Show when="signed-out">
              <div className="flex flex-wrap items-center gap-3">
                <SignInButton mode="modal">
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <Cloud className="h-4 w-4 text-slate-500" />
                    <span>Sign In Free to Sync Business Profile</span>
                  </button>
                </SignInButton>
              </div>
            </Show>
            <Show when="signed-in">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <Check className="h-4 w-4" />
                <span>Signed in &mdash; Business Profile synced to cloud</span>
              </span>
            </Show>
          </Suspense>

          <span className="text-[11px] text-slate-500">
            Cancel anytime &bull; ZAR pricing
          </span>
        </div>
      </div>
    </div>
  );
}
