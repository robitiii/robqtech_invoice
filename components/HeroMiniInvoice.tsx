"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

const SAMPLE_CLIENTS = [
  "Thabo Mokoena Consulting",
  "KZN Solar & Electrical",
  "Karoo Roasters",
];

const QUOTE_ITEMS = [
  { id: "inverter", label: "5kVA Hybrid Inverter & DB Wiring", amount: 14500 },
  { id: "labour", label: "Installation, Testing & CoC", amount: 3800 },
  { id: "callout", label: "Site inspection & call-out fee", amount: 650 },
];

const INVOICE_ITEMS = [
  { id: "design", label: "Brand & website design, 15 hrs", amount: 5250 },
  { id: "logo", label: "Logo & identity package", amount: 2250 },
  { id: "hosting", label: "Monthly hosting & support", amount: 1200 },
];

function formatR(val: number): string {
  return `R ${val.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function HeroMiniInvoice() {
  const [docMode, setDocMode] = useState<"QUOTE" | "INVOICE">("QUOTE");
  const [selectedClient, setSelectedClient] = useState(SAMPLE_CLIENTS[0]);
  const [checkedIds, setCheckedIds] = useState<string[]>([
    "inverter",
    "labour",
    "design",
    "logo",
  ]);
  const [vatOn, setVatOn] = useState(true);

  const activeItems = docMode === "QUOTE" ? QUOTE_ITEMS : INVOICE_ITEMS;

  function toggleItem(id: string) {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  const subtotal = activeItems.reduce(
    (sum, item) => (checkedIds.includes(item.id) ? sum + item.amount : sum),
    0
  );
  const vat = vatOn ? subtotal * 0.15 : 0;
  const total = subtotal + vat;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.12)]">
      {/* Mode Switcher: Quotation vs Tax Invoice */}
      <div className="mb-4 flex items-center justify-between gap-2 rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setDocMode("QUOTE")}
          className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
            docMode === "QUOTE"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Quotation
        </button>
        <button
          type="button"
          onClick={() => setDocMode("INVOICE")}
          className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
            docMode === "INVOICE"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Tax Invoice
        </button>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between border-b border-slate-100 pb-4">
        <div>
          <p className="font-mono text-sm font-bold text-slate-900">
            {docMode === "QUOTE" ? "QT-0042" : "INV-0042"}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {docMode === "QUOTE"
              ? "QUOTATION"
              : vatOn
              ? "TAX INVOICE"
              : "INVOICE"}{" "}
            &bull; RobQTech Solutions
          </p>
        </div>
        <span
          className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider ${
            docMode === "QUOTE"
              ? "bg-sky-50 text-[#0369a1]"
              : "bg-emerald-50 text-[#065f46]"
          }`}
        >
          {docMode === "QUOTE" ? "READY TO SEND" : "EFT + PAYSHAP"}
        </span>
      </div>

      {/* Bill To Pills */}
      <div className="mt-4">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Bill to
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {SAMPLE_CLIENTS.map((client) => {
            const active = selectedClient === client;
            return (
              <button
                key={client}
                type="button"
                onClick={() => setSelectedClient(client)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "border-[#0284c7] bg-sky-50/70 text-[#0369a1]"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                {client}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Line Items */}
      <div className="mt-5">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Line items. Tap to add or remove.
        </p>
        <div className="mt-2 divide-y divide-slate-100 border-t border-b border-slate-100">
          {activeItems.map((item) => {
            const checked = checkedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                className="flex w-full items-center justify-between py-2.5 text-left transition hover:bg-slate-50/70"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded border transition ${
                      checked
                        ? "border-[#0284c7] bg-[#0284c7] text-white"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {checked && <Check className="h-3 w-3 stroke-[3]" />}
                  </span>
                  <span
                    className={`text-xs ${
                      checked
                        ? "font-medium text-slate-800"
                        : "text-slate-400 line-through"
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
                <span className="font-mono text-xs font-semibold text-slate-800">
                  {formatR(item.amount)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 15% SARS VAT Toggle */}
      <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
        <span className="text-[11px] text-slate-600">
          VAT registered? Adds 15% and the words{" "}
          <strong className="text-slate-800">Tax Invoice</strong>.
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={vatOn}
          aria-label="Toggle 15% SARS VAT preview"
          onClick={() => setVatOn((v) => !v)}
          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
            vatOn ? "bg-[#065f46]" : "bg-slate-300"
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
              vatOn ? "translate-x-4" : "translate-x-0"
            }`}
          />
        </button>
      </div>

      {/* Totals */}
      <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs">
        <div className="flex justify-between text-slate-500">
          <span>Subtotal</span>
          <span className="font-mono">{formatR(subtotal)}</span>
        </div>
        <div className="flex justify-between text-slate-500">
          <span>{vatOn ? "VAT (15% SARS)" : "VAT not applicable"}</span>
          <span className="font-mono">{formatR(vat)}</span>
        </div>
        <div className="flex items-baseline justify-between pt-1.5">
          <span className="text-sm font-bold text-slate-900">
            {docMode === "QUOTE" ? "Estimated total" : "Total due"}
          </span>
          <span className="font-mono text-xl font-extrabold text-slate-900">
            {formatR(total)}
          </span>
        </div>
      </div>

      <Link
        href="/app"
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#065f46] py-2.5 text-xs font-bold text-white transition hover:bg-[#047857]"
      >
        <span>
          {docMode === "QUOTE"
            ? `Create this quote for ${selectedClient.split(" ")[0]}`
            : `Create this invoice for ${selectedClient.split(" ")[0]}`}
        </span>
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
