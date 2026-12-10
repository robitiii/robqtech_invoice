"use client";

import React, { Suspense, useState } from "react";
import { Show, SignInButton } from "@clerk/nextjs";
import {
  Check,
  Cloud,
  CreditCard,
  Lock,
  Sparkles,
  X,
  ArrowRight,
  Loader2,
  ShieldCheck,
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
      "Free accounts include up to 5 cloud-saved invoices. Upgrade to Standard or Pro for unlimited cloud storage.",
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
      "Send invoices directly to your client's inbox with a hosted /i/[id] page, pending status, and Pay Now link (Pro).",
    recommended: "PRO",
  },
  CLOUD_SYNC: {
    title: "Cloud Sync Across Devices",
    subtitle:
      "Sign in to sync your Business Profile and EFT details for free, or upgrade for unlimited invoices & client delivery.",
    recommended: "STANDARD",
  },
  UPGRADE_CTA: {
    title: "Choose Your RobQTech Billing Plan",
    subtitle:
      "Start free with Business Profile sync, or upgrade to Standard or Pro as your business grows.",
    recommended: "PRO",
  },
};

const FREE_FEATURES = [
  "Unlimited A4 PDF & Print exports",
  "15% SARS VAT & R5,000 compliance checks",
  "Business Profile & EFT cloud sync (when signed in)",
  "Up to 5 cloud-saved invoices",
];

const STANDARD_FEATURES = [
  "Everything in Free, plus:",
  "Unlimited cloud-saved invoices",
  "Client Directory & 1-click autofill",
  "Remove RobQTech branding footer",
];

const PRO_FEATURES = [
  "Everything in Standard, plus:",
  "Direct-to-client email delivery",
  "Hosted client invoice page (/i/[id])",
  "Embedded 'Pay Now' payment link",
  "Pending / Paid status tracking",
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
        setFeedback("Sign in first using the button below to activate your 7-day free trial.");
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
      setFeedback(
        data.message ??
          `Selected ${targetPlan} (R${amountZar}/mo). PayFast checkout is ready.`
      );
    } catch {
      setFeedback("Unable to reach checkout endpoint. Please try again.");
    } finally {
      setLoadingPlan(null);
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
            <span>RobQTech Billing Plans</span>
          </div>
          <h2
            id="pro-modal-title"
            className="mt-2.5 text-xl font-bold tracking-tight text-slate-900"
          >
            {copy.title}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{copy.subtitle}</p>
        </div>

        {/* 3-Tier Plan Comparison */}
        <div className="grid gap-4 p-6 md:grid-cols-3">
          {/* Tier 1: Free */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4">
            <div>
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-bold text-slate-900">Free</h3>
                <span className="text-lg font-bold text-slate-900">R0</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Solo freelancers &amp; starters
              </p>
              <ul className="mt-4 space-y-2.5">
                {FREE_FEATURES.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-xs text-slate-600"
                  >
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-5 pt-3 border-t border-slate-100">
              <span className="inline-flex w-full items-center justify-center rounded-lg bg-slate-100 py-2 text-xs font-semibold text-slate-600">
                {currentPlan === "FREE" ? "Current Plan" : "Included"}
              </span>
            </div>
          </div>

          {/* Tier 2: Standard */}
          <div
            className={`relative flex flex-col justify-between rounded-xl border-2 p-4 ${
              copy.recommended === "STANDARD"
                ? "border-[#0284c7] bg-sky-50/30"
                : "border-slate-200 bg-white"
            }`}
          >
            {copy.recommended === "STANDARD" && (
              <span className="absolute -top-2.5 right-4 rounded-full bg-[#0284c7] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                Recommended
              </span>
            )}
            <div>
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-bold text-slate-900">Standard</h3>
                <div className="text-right">
                  <span className="text-lg font-bold text-[#0369a1]">R29.99</span>
                  <span className="text-xs text-slate-500">/mo</span>
                </div>
              </div>
              <p className="mt-0.5 text-xs text-slate-600">
                White-label &amp; client directory
              </p>
              <ul className="mt-4 space-y-2.5">
                {STANDARD_FEATURES.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-xs font-medium text-slate-800"
                  >
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0284c7]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => handleCheckout("STANDARD")}
                disabled={loadingPlan !== null || currentPlan === "STANDARD"}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0284c7] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0369a1] disabled:opacity-60"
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

          {/* Tier 3: Pro */}
          <div
            className={`relative flex flex-col justify-between rounded-xl border-2 p-4 ${
              copy.recommended === "PRO"
                ? "border-[#065f46] bg-emerald-50/30"
                : "border-emerald-200 bg-emerald-50/15"
            }`}
          >
            <span className="absolute -top-2.5 right-4 rounded-full bg-[#065f46] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              Full Automation
            </span>
            <div>
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-bold text-slate-900">Pro</h3>
                <div className="text-right">
                  <span className="text-lg font-bold text-[#065f46]">R89.99</span>
                  <span className="text-xs text-slate-500">/mo</span>
                </div>
              </div>
              <p className="mt-0.5 text-xs text-slate-600">
                Direct client delivery &amp; Pay Now links
              </p>
              <ul className="mt-4 space-y-2.5">
                {PRO_FEATURES.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-xs font-medium text-slate-800"
                  >
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#065f46]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-5 pt-3 border-t border-slate-100 space-y-2">
              {!hasUsedTrial && currentPlan === "FREE" && (
                <button
                  type="button"
                  onClick={handleStartTrial}
                  disabled={loadingTrial}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#065f46] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#047857] disabled:opacity-60"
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
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition disabled:opacity-60 ${
                  !hasUsedTrial && currentPlan === "FREE"
                    ? "border border-[#065f46]/30 bg-white text-[#065f46] hover:bg-emerald-50"
                    : "bg-[#065f46] text-white shadow-sm hover:bg-[#047857]"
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
