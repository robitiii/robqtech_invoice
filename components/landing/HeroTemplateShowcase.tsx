"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { TemplateRenderer } from "@/components/invoice-templates/TemplateRenderer";
import {
  TEMPLATE_LIST,
  TemplateKey,
  computeSampleTotals,
  formatZarCents,
} from "@/components/invoice-templates/types";

const DEFAULT_ACCENT: Record<TemplateKey, string> = {
  compact: "#065f46",
  clean: "#1a73e8",
  executive: "#0f172a",
  bold: "#0f766e",
};

export function HeroTemplateShowcase() {
  const [template, setTemplate] = useState<TemplateKey>("clean");
  const [showVat, setShowVat] = useState<boolean>(true);

  const totals = useMemo(
    () => computeSampleTotals("TAX_INVOICE", showVat),
    [showVat]
  );

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-[0_30px_80px_-24px_rgba(7,11,20,0.45)]">
      {/* Control header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 sm:px-5">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-md border border-slate-200 bg-white p-0.5 text-xs font-medium">
          {TEMPLATE_LIST.map((t) => {
            const active = template === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTemplate(t.key)}
                className={`rounded px-3 py-1.5 transition-colors ${
                  active
                    ? "bg-[#070b14] text-white"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                {t.name}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowVat((prev) => !prev)}
          aria-pressed={showVat}
          className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
        >
          <span
            className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
              showVat ? "bg-[#1a73e8]" : "bg-slate-300"
            }`}
          >
            <span
              className={`h-3 w-3 rounded-full bg-white transition-transform ${
                showVat ? "translate-x-3" : "translate-x-0"
              }`}
            />
          </span>
          <span>15% SARS VAT</span>
        </button>
      </div>

      {/* Interactive preview body */}
      <div className="grid grid-cols-1 items-start gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="mx-auto w-full max-w-[520px]">
          <TemplateRenderer
            options={{
              template,
              accentColor: DEFAULT_ACCENT[template],
              docType: "TAX_INVOICE",
              showVat,
              showPoNumber: true,
              showBanking: true,
              showPaymentSummary: false,
            }}
          />
        </div>

        <div className="flex h-full flex-col justify-between space-y-4 lg:pt-2">
          <div className="space-y-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Live Total Calculation
              </p>
              <p className="font-display mt-2 text-3xl font-bold tabular-nums text-slate-950">
                {formatZarCents(totals.amountDueCents)}
              </p>
              <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-2.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Excl. VAT Subtotal</span>
                  <span className="font-mono tabular-nums">
                    {formatZarCents(totals.subtotalCents)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>15% SARS VAT</span>
                  <span className="font-mono tabular-nums">
                    {formatZarCents(totals.vatCents)}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Included in Every Export
              </p>
              <ul className="mt-2.5 space-y-2 text-xs text-slate-700">
                {[
                  "Exact A4 ratio ready for WhatsApp & email PDFs",
                  showVat
                    ? "Tax Invoice wording with Seller & Client VAT numbers"
                    : "Non-VAT Invoice heading ready for sole traders",
                  "SA EFT bank details, branch code & PayShap ID",
                  "Integer ZAR cent math with zero rounding drift",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1a73e8]"
                      strokeWidth={1.75}
                    />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <Link
            href={`/app?template=${template}`}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#1a73e8] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1557b0]"
          >
            <span>Open {TEMPLATE_LIST.find((t) => t.key === template)?.name} Template Free</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </Link>
        </div>
      </div>
    </div>
  );
}
