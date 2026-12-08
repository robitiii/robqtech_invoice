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
} from "lucide-react";
import { ProFeatureKey } from "@/types/invoice";

interface ProModalProps {
  isOpen: boolean;
  featureKey: ProFeatureKey | null;
  onClose: () => void;
}

const FEATURE_COPY: Record<
  ProFeatureKey,
  { title: string; subtitle: string }
> = {
  REMOVE_BRANDING: {
    title: "Remove RobQTech Branding",
    subtitle:
      "Send clean, white-label Tax Invoices and Quotes with zero footer attribution.",
  },
  CLIENT_DIRECTORY: {
    title: "Save to Client Directory",
    subtitle:
      "Store unlimited South African & international clients with VAT numbers and instant autofill.",
  },
  PAY_NOW_LINK: {
    title: "Embed 'Pay Now' Link (Paystack / Yoco)",
    subtitle:
      "Get paid faster by embedding an instant card & EFT payment button directly on your PDF.",
  },
  CLOUD_SYNC: {
    title: "Cloud Sync Across Devices",
    subtitle:
      "Sign in with Google to back up your business profile, logo, and invoice history in Firestore.",
  },
  UPGRADE_CTA: {
    title: "Upgrade to RobQTech Billing Pro",
    subtitle:
      "Unlock white-label PDFs, client directory, Paystack/Yoco links, and cloud sync.",
  },
};

const FREE_FEATURES = [
  "Unlimited A4 PDF & Print exports",
  "15% SARS VAT & R5,000 compliance checks",
  "EFT banking & PayShap ID block",
  "ZAR, USD, EUR & GBP currencies",
  "Automatic browser draft saving",
];

const PRO_FEATURES = [
  "Everything in Free, plus:",
  "Remove RobQTech footer branding",
  "Unlimited Client Directory & autofill",
  "Embed Paystack / Yoco 'Pay Now' link",
  "Cloud sync across devices (Firestore)",
  "Recurring invoice & payment reminders",
];

export function ProModal({ isOpen, featureKey, onClose }: ProModalProps) {
  const [loadingCheckout, setLoadingCheckout] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!isOpen) return null;

  const copy = FEATURE_COPY[featureKey ?? "UPGRADE_CTA"];

  async function handleCheckout() {
    setLoadingCheckout(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: "PRO_MONTHLY",
          amountZar: 129,
          triggerFeature: featureKey ?? "UPGRADE_CTA",
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        authorizationUrl?: string | null;
      };
      if (data.authorizationUrl) {
        window.location.href = data.authorizationUrl;
        return;
      }
      setFeedback(
        data.message ??
          "Checkout endpoint ready. Connect your Paystack secret key in .env.local to go live."
      );
    } catch {
      setFeedback("Unable to reach checkout endpoint. Please try again.");
    } finally {
      setLoadingCheckout(false);
    }
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-modal-title"
    >
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Top Header */}
        <div className="border-b border-slate-100 bg-slate-50/80 px-6 py-5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upgrade modal"
            className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#065f46]">
            <Lock className="h-3 w-3" />
            <span>Pro Feature</span>
          </div>
          <h2
            id="pro-modal-title"
            className="mt-2.5 text-xl font-bold tracking-tight text-slate-900"
          >
            {copy.title}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{copy.subtitle}</p>
        </div>

        {/* Plan Comparison */}
        <div className="grid gap-4 p-6 sm:grid-cols-2">
          {/* Free Tier */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-baseline justify-between">
              <h3 className="text-sm font-bold text-slate-900">Free</h3>
              <span className="text-lg font-bold text-slate-900">R0</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Forever free for solo freelancers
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

          {/* Pro Tier */}
          <div className="relative rounded-xl border-2 border-[#065f46] bg-emerald-50/30 p-4">
            <span className="absolute -top-2.5 right-4 rounded-full bg-[#065f46] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              Most Popular
            </span>
            <div className="flex items-baseline justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                RobQTech Pro
              </h3>
              <div className="text-right">
                <span className="text-lg font-bold text-[#065f46]">R129</span>
                <span className="text-xs text-slate-500">/month</span>
              </div>
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              Built for growing SA agencies &amp; SMEs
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
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div className="mx-6 mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            {feedback}
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <Suspense fallback={null}>
            <Show when="signed-out">
              <SignInButton mode="modal">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Cloud className="h-4 w-4 text-slate-500" />
                  <span>Sign In / Create Account</span>
                </button>
              </SignInButton>
            </Show>
            <Show when="signed-in">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <Check className="h-4 w-4" />
                <span>Signed in with Clerk</span>
              </span>
            </Show>
          </Suspense>

          <button
            type="button"
            onClick={handleCheckout}
            disabled={loadingCheckout}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#065f46] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#047857] disabled:opacity-60"
          >
            {loadingCheckout ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CreditCard className="h-4 w-4" />
            )}
            <span>Upgrade Now — R129/mo</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
