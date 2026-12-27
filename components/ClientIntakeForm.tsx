"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";
import { RobQTechLogo } from "@/components/RobQTechLogo";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#0284c7] focus:outline-none focus:ring-2 focus:ring-[#0284c7]/15";

export function ClientIntakeForm({ ownerId }: { ownerId: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [vatNumber, setVatNumber] = useState("");
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!acceptedPrivacy) {
      setError(
        "Please confirm the privacy notice before submitting your billing details."
      );
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerId,
          name,
          email,
          phone,
          address,
          vatNumber,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to submit details.");
        return;
      }
      setDone(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex justify-center">
          <RobQTechLogo />
        </div>

        {done ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h1 className="mt-3 text-lg font-bold text-slate-900">
              Billing Details Saved
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Thank you! Your details have been sent directly to your supplier
              so they can prepare your invoice.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="text-center">
              <h1 className="text-lg font-bold text-slate-900">
                Share Your Billing Details
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Takes 15 seconds &mdash; used to generate your Tax Invoice.
              </p>
            </div>

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Company / Full Name *
              </label>
              <input
                required
                type="text"
                placeholder="e.g. Karoo Roasters (Pty) Ltd"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Billing Email
                </label>
                <input
                  type="email"
                  placeholder="accounts@company.co.za"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  WhatsApp / Phone
                </label>
                <input
                  type="tel"
                  placeholder="082 555 0192"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Physical Address (Required for VAT &gt; R5,000)
              </label>
              <textarea
                rows={2}
                placeholder="Street address, City, Postal Code"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                VAT Number (Optional, 10 digits)
              </label>
              <input
                type="text"
                maxLength={10}
                placeholder="4123456789"
                value={vatNumber}
                onChange={(e) => setVatNumber(e.target.value)}
                className={`${inputClass} font-mono`}
              />
            </div>

            <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-[11px] leading-relaxed text-slate-600">
              <input
                type="checkbox"
                required
                checked={acceptedPrivacy}
                onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-slate-300 text-[#0284c7] focus:ring-[#0284c7]"
              />
              <span>
                I consent to sharing these details with my supplier for
                quotation and invoicing purposes, and acknowledge RobQTech
                Billing&apos;s{" "}
                <Link
                  href="/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#0284c7] underline underline-offset-2"
                >
                  Privacy Policy (POPIA)
                </Link>{" "}
                and{" "}
                <Link
                  href="/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#0284c7] underline underline-offset-2"
                >
                  Terms of Service
                </Link>
                .
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0284c7] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0369a1] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Submit Billing Details</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
