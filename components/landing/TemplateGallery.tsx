"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, FileCheck2, Layers, Palette, ShieldCheck } from "lucide-react";
import { TemplateRenderer } from "@/components/invoice-templates/TemplateRenderer";
import {
  CURATED_ACCENTS,
  SampleDocType,
  TEMPLATE_LIST,
  TemplateKey,
} from "@/components/invoice-templates/types";

const DOC_TYPES: { key: SampleDocType; label: string }[] = [
  { key: "QUOTE", label: "Quote" },
  { key: "DEPOSIT_INVOICE", label: "Deposit Invoice" },
  { key: "TAX_INVOICE", label: "Tax Invoice" },
];

const GALLERY_PILLARS = [
  {
    icon: Palette,
    title: "Upload your logo once",
    desc: "Your logo, business address, and EFT details populate every new quote and invoice automatically.",
  },
  {
    icon: Layers,
    title: "Live A4 preview as you type",
    desc: "Review spacing, line totals, and 15% VAT in real time before generating a PDF.",
  },
  {
    icon: FileCheck2,
    title: "Match every document type",
    desc: "Switch cleanly between Quotation, Deposit Invoice, and SARS Tax Invoice layouts.",
  },
  {
    icon: ShieldCheck,
    title: "Zero third-party footer on paid plans",
    desc: "Standard and Pro remove RobQTech attribution so clients see strictly your brand.",
  },
];

export function TemplateGallery() {
  const [template, setTemplate] = useState<TemplateKey>("clean");
  const [accentColor, setAccentColor] = useState<string>("#1a73e8");
  const [docType, setDocType] = useState<SampleDocType>("TAX_INVOICE");
  const [showPoNumber, setShowPoNumber] = useState<boolean>(true);
  const [showVat, setShowVat] = useState<boolean>(true);
  const [showBanking, setShowBanking] = useState<boolean>(true);
  const [showPaymentSummary, setShowPaymentSummary] = useState<boolean>(true);

  const selectedMeta =
    TEMPLATE_LIST.find((t) => t.key === template) ?? TEMPLATE_LIST[1];

  return (
    <div className="space-y-10">
      {/* 4 Symmetric Template Thumbnails */}
      <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-4">
        {TEMPLATE_LIST.map((item) => {
          const active = template === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTemplate(item.key)}
              className={`group flex w-[78%] shrink-0 snap-center flex-col rounded-lg border p-3 text-left transition-colors md:w-auto ${
                active
                  ? "border-[#1a73e8] bg-blue-50/40 ring-1 ring-[#1a73e8]"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="relative aspect-[210/297] w-full overflow-hidden rounded border border-slate-200 bg-white">
                <div className="pointer-events-none origin-top-left scale-[0.42] w-[238%]">
                  <TemplateRenderer
                    options={{
                      template: item.key,
                      accentColor,
                      docType,
                      showVat,
                      showPoNumber,
                      showBanking,
                      showPaymentSummary,
                    }}
                    className="border-0 shadow-none"
                  />
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold text-slate-950">
                  {item.name}
                </span>
                {active && (
                  <span className="rounded bg-[#1a73e8] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                    Selected
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {item.tagline}
              </p>
            </button>
          );
        })}
      </div>

      {/* Interactive Preview Panel */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)]">
          {/* Controls Column */}
          <div className="flex flex-col justify-between border-b border-slate-200 bg-white p-6 lg:border-b-0 lg:border-r">
            <div className="space-y-6">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1a73e8]">
                  Interactive Preview Studio
                </p>
                <h3 className="font-display mt-1 text-xl font-bold text-slate-950">
                  {selectedMeta.name} Template
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  {selectedMeta.tagline}. Customize swatches, document type, and
                  South African compliance toggles live.
                </p>
              </div>

              {/* Accent Swatches */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Accent Color
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
                  {CURATED_ACCENTS.map((swatch) => {
                    const active = accentColor === swatch.hex;
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        onClick={() => setAccentColor(swatch.hex)}
                        aria-label={swatch.name}
                        title={swatch.name}
                        className={`h-8 w-8 rounded-full border-2 transition-transform ${
                          active
                            ? "scale-110 border-slate-900 ring-2 ring-slate-200"
                            : "border-white ring-1 ring-slate-200 hover:scale-105"
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Doc Type Switcher */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Document Type
                </p>
                <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-md border border-slate-200 bg-slate-50 p-1 text-xs font-medium">
                  {DOC_TYPES.map((dt) => {
                    const active = docType === dt.key;
                    return (
                      <button
                        key={dt.key}
                        type="button"
                        onClick={() => setDocType(dt.key)}
                        className={`rounded px-2 py-1.5 transition-colors ${
                          active
                            ? "bg-white font-semibold text-slate-950 shadow-2xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {dt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Toggles */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Display Toggles
                </p>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                  {[
                    { label: "Show PO #", checked: showPoNumber, set: setShowPoNumber },
                    { label: "Show 15% VAT", checked: showVat, set: setShowVat },
                    { label: "Show PayShap / EFT", checked: showBanking, set: setShowBanking },
                    {
                      label: "Show Payment Summary",
                      checked: showPaymentSummary,
                      set: setShowPaymentSummary,
                    },
                  ].map((opt) => (
                    <label
                      key={opt.label}
                      className="flex cursor-pointer items-center justify-between rounded-md border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100/70"
                    >
                      <span>{opt.label}</span>
                      <input
                        type="checkbox"
                        checked={opt.checked}
                        onChange={(e) => opt.set(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-[#1a73e8] focus:ring-[#1a73e8]"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <Link
              href={`/app?template=${template}`}
              className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#1a73e8] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1557b0]"
            >
              <span>Use this template free</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>

          {/* Live Preview Stage */}
          <div className="flex items-center justify-center p-5 sm:p-8">
            <div className="w-full max-w-[490px]">
              <TemplateRenderer
                options={{
                  template,
                  accentColor,
                  docType,
                  showVat,
                  showPoNumber,
                  showBanking,
                  showPaymentSummary,
                }}
                className="shadow-lg"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 4-Column Hairline Sub-Grid */}
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-4">
        {GALLERY_PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div
              key={pillar.title}
              className="flex h-full flex-col bg-white p-5"
            >
              <Icon
                className="h-5 w-5 text-slate-700"
                strokeWidth={1.75}
              />
              <h4 className="font-display mt-3 text-sm font-bold text-slate-950">
                {pillar.title}
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {pillar.desc}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
