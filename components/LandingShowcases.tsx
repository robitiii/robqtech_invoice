"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  RefreshCw,
  Send,
  Sparkles,
  Wrench,
} from "lucide-react";

interface TradeQuotePreset {
  id: string;
  label: string;
  business: string;
  client: string;
  location: string;
  quoteNo: string;
  items: { desc: string; qty: number; rate: number }[];
  note: string;
}

const TRADE_PRESETS: TradeQuotePreset[] = [
  {
    id: "solar",
    label: "Solar Installer",
    business: "Helios Solar & Backup (Pty) Ltd",
    client: "M. van der Merwe",
    location: "Centurion, Gauteng",
    quoteNo: "QT-2026-014",
    items: [
      { desc: "5kVA Hybrid Inverter + 5.12kWh LiFePO4 Battery", qty: 1, rate: 28500 },
      { desc: "6 x 550W Mono Solar Panels & Roof Mounting", qty: 1, rate: 16200 },
      { desc: "AC/DC Protection, Cabling & CoC Sign-off", qty: 1, rate: 4800 },
    ],
    note: "50% deposit on acceptance; balance due on commissioning.",
  },
  {
    id: "electrician",
    label: "Electrician",
    business: "SparkPro Electrical Services",
    client: "Bistro on Bree",
    location: "Cape Town, Western Cape",
    quoteNo: "QT-2026-089",
    items: [
      { desc: "3-Phase Distribution Board Upgrade & Surge Arrester", qty: 1, rate: 6400 },
      { desc: "20A Circuit Breakers & Earth Leakage Unit", qty: 4, rate: 420 },
      { desc: "Labour, Testing & Electrical CoC Certificate", qty: 1, rate: 2200 },
    ],
    note: "Valid for 14 days. CoC issued upon final settlement.",
  },
  {
    id: "plumber",
    label: "Plumber",
    business: "FlowRight Plumbing & Geysers",
    client: "S. Govender",
    location: "Umhlanga, KwaZulu-Natal",
    quoteNo: "QT-2026-052",
    items: [
      { desc: "200L High-Pressure Solar/Electric Geyser + Drip Tray", qty: 1, rate: 9800 },
      { desc: "Copper Piping, Vacuum Breakers & Pressure Valve", qty: 1, rate: 1950 },
      { desc: "Old Geyser Removal & Certified Installation", qty: 1, rate: 2400 },
    ],
    note: "PIRB Certificate of Compliance included.",
  },
  {
    id: "contractor",
    label: "Contractor",
    business: "Mzansi Build & Renovations",
    client: "Oakwood Estates HOA",
    location: "Sandton, Johannesburg",
    quoteNo: "QT-2026-031",
    items: [
      { desc: "Perimeter Wall Waterproofing & Crack Sealing (45m2)", qty: 45, rate: 185 },
      { desc: "Exterior Primer & 2 Coats Weatherguard Paint", qty: 45, rate: 140 },
      { desc: "Scaffolding, Prep & Site Clean-up", qty: 1, rate: 3200 },
    ],
    note: "5-year workmanship warranty on waterproofing.",
  },
  {
    id: "freelancer",
    label: "Freelancer",
    business: "Kagiso Digital Studio",
    client: "Karoo Roasters (Pty) Ltd",
    location: "Stellenbosch, Western Cape",
    quoteNo: "QT-2026-019",
    items: [
      { desc: "E-Commerce Website Redesign & Mobile Checkout", qty: 1, rate: 14500 },
      { desc: "PayFast & Courier Integration Setup", qty: 1, rate: 3500 },
      { desc: "SEO Metadata & Launch Handover", qty: 1, rate: 2000 },
    ],
    note: "Includes 2 revision rounds before go-live.",
  },
];

function formatZar(amount: number) {
  return `R ${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function QuotationsShowcase() {
  const [activeTrade, setActiveTrade] = useState<string>("solar");
  const [converted, setConverted] = useState<boolean>(false);

  const preset =
    TRADE_PRESETS.find((t) => t.id === activeTrade) ?? TRADE_PRESETS[0];
  const subtotal = preset.items.reduce((s, i) => s + i.qty * i.rate, 0);
  const vat = subtotal * 0.15;
  const total = subtotal + vat;
  const docNo = converted
    ? preset.quoteNo.replace("QT-", "INV-")
    : preset.quoteNo;

  return (
    <div className="space-y-6">
      {/* Trade Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {TRADE_PRESETS.map((t) => {
          const isActive = t.id === activeTrade;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTrade(t.id);
                setConverted(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                isActive
                  ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
              }`}
            >
              <Wrench className="h-3 w-3 opacity-75" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Interactive Quote -> Invoice Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_50px_-20px_rgba(15,23,42,0.12)]">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3">
          <div className="flex items-center gap-2.5">
            <span
              className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold uppercase ${
                converted
                  ? "bg-emerald-100 text-[#065f46]"
                  : "bg-sky-100 text-[#0369a1]"
              }`}
            >
              {converted ? "TAX INVOICE" : "QUOTATION"}
            </span>
            <span className="font-mono text-xs font-bold text-slate-800">
              #{docNo}
            </span>
            <span className="hidden text-xs text-slate-500 sm:inline">
              &bull; {preset.business}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setConverted((c) => !c)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                converted
                  ? "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  : "bg-[#0284c7] text-white shadow-xs hover:bg-[#0369a1]"
              }`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>
                {converted
                  ? "Reset to Quotation"
                  : "1-Click Convert to Invoice"}
              </span>
            </button>
            <Link
              href="/app"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <span>Try in Workspace</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>

        {/* Document Body */}
        <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Prepared For
                </p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {preset.client}
                </p>
                <p className="text-xs text-slate-500">{preset.location}</p>
              </div>
              <div className="text-left sm:text-right">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Status
                </p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-[#065f46]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>
                    {converted
                      ? "Converted to Tax Invoice • Ready for Payment"
                      : "Quote Accepted • Ready to Convert"}
                  </span>
                </p>
              </div>
            </div>

            {/* Materials & Labour Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3.5 py-2.5">Materials &amp; Labour</th>
                    <th className="px-3 py-2.5 text-right">Qty</th>
                    <th className="px-3.5 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {preset.items.map((item) => (
                    <tr key={item.desc}>
                      <td className="px-3.5 py-2.5 font-medium text-slate-800">
                        {item.desc}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono text-slate-500">
                        {item.qty}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-slate-900">
                        {formatZar(item.qty * item.rate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-[11px] text-slate-500">
              <strong className="text-slate-700">Terms &amp; Notes:</strong>{" "}
              {preset.note}
            </p>
          </div>

          {/* Right Summary & Payment Block */}
          <div className="lg:col-span-4 flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal (Excl. VAT)</span>
                <span className="font-mono">{formatZar(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>15% SARS VAT</span>
                <span className="font-mono">{formatZar(vat)}</span>
              </div>
              <div className="flex items-baseline justify-between border-t border-slate-200 pt-2.5">
                <span className="font-bold text-slate-900">
                  {converted ? "Total Due" : "Quoted Total"}
                </span>
                <span className="font-mono text-lg font-extrabold text-slate-900">
                  {formatZar(total)}
                </span>
              </div>
            </div>

            {converted ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-[11px] text-[#065f46] space-y-1.5">
                <p className="font-bold flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>EFT &amp; PayShap Auto-Attached</span>
                </p>
                <p className="font-mono text-[10px]">
                  FNB &bull; Acc 62819402811 &bull; Ref {docNo}
                </p>
                <p className="text-[10px] text-emerald-800">
                  Ready to send via WhatsApp PDF or hosted Pay Now link.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-[11px] text-[#0369a1] space-y-1.5">
                <p className="font-bold flex items-center gap-1.5">
                  <Send className="h-3.5 w-3.5" />
                  <span>Send Quote on WhatsApp or Email</span>
                </p>
                <p className="text-[10px] text-slate-600">
                  Once your client approves, click{" "}
                  <strong>1-Click Convert to Invoice</strong> above—zero
                  re-typing.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function DashboardShowcase() {
  const bars = [
    { label: "Oct", rev: 48, rec: 44, exp: 12 },
    { label: "Nov", rev: 62, rec: 55, exp: 16 },
    { label: "Dec", rev: 52, rec: 49, exp: 11 },
    { label: "Jan", rev: 78, rec: 70, exp: 18 },
    { label: "Feb", rev: 92, rec: 84, exp: 20 },
    { label: "Mar", rev: 74, rec: 64, exp: 15 },
  ];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-[0_20px_50px_-20px_rgba(15,23,42,0.1)] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Live Receivables &amp; Reports Preview
          </p>
          <p className="text-sm font-bold text-slate-900">
            Track every Rand from quote to settled EFT
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-[#065f46]">
          <FileText className="h-3 w-3" />
          <span>Auto Overdue Reminders ON</span>
        </span>
      </div>

      {/* Mini KPI Row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <p className="text-[10px] font-medium text-slate-500">Outstanding</p>
          <p className="mt-0.5 font-mono text-sm sm:text-base font-extrabold text-slate-900">
            R 42,000
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <p className="text-[10px] font-medium text-slate-500">Collected</p>
          <p className="mt-0.5 font-mono text-sm sm:text-base font-extrabold text-[#065f46]">
            R 148,500
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <p className="text-[10px] font-medium text-slate-500">Net Income</p>
          <p className="mt-0.5 font-mono text-sm sm:text-base font-extrabold text-[#0284c7]">
            R 118,400
          </p>
        </div>
      </div>

      {/* Mini Grouped Bar Chart + Aging */}
      <div className="grid gap-4 sm:grid-cols-12">
        <div className="sm:col-span-7 rounded-xl border border-slate-200 p-3.5">
          <p className="text-xs font-bold text-slate-800 mb-3">
            Revenue vs Receipts &amp; Expenses
          </p>
          <div className="flex h-28 items-end justify-between gap-2 border-b border-slate-200 pb-1">
            {bars.map((b) => (
              <div
                key={b.label}
                className="flex flex-1 h-full items-end justify-center gap-0.5"
              >
                <div
                  className="w-2 rounded-t-xs bg-blue-500"
                  style={{ height: `${b.rev}%` }}
                />
                <div
                  className="w-2 rounded-t-xs bg-emerald-500"
                  style={{ height: `${b.rec}%` }}
                />
                <div
                  className="w-2 rounded-t-xs bg-orange-500"
                  style={{ height: `${b.exp}%` }}
                />
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-[10px] text-slate-400">
            {bars.map((b) => (
              <span key={b.label} className="flex-1 text-center">
                {b.label}
              </span>
            ))}
          </div>
        </div>

        <div className="sm:col-span-5 rounded-xl border border-slate-200 p-3.5 flex flex-col justify-between">
          <p className="text-xs font-bold text-slate-800">Outstanding aging</p>
          <div className="space-y-2 text-[11px] mt-2">
            <div className="flex justify-between">
              <span className="text-slate-600">0–30 days</span>
              <span className="font-mono font-bold text-slate-900">
                R 28,000
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">31–60 days</span>
              <span className="font-mono font-bold text-slate-900">
                R 9,800
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">61–90 days</span>
              <span className="font-mono font-bold text-rose-600">R 2,800</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">90+ days</span>
              <span className="font-mono font-bold text-rose-600">R 1,400</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
