"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowsLeftRight,
  Bank,
  Briefcase,
  ChartBar,
  CheckCircle,
  Drop,
  HardHat,
  Lightning,
  PaperPlaneTilt,
  Pause,
  Play,
  SunHorizon,
} from "@phosphor-icons/react";

interface TradeQuotePreset {
  id: string;
  label: string;
  business: string;
  client: string;
  location: string;
  quoteNo: string;
  statusTag: string;
  items: { desc: string; qty: number; rate: number }[];
  note: string;
  Icon: React.ComponentType<{
    size?: number;
    weight?: "duotone" | "fill" | "regular" | "bold";
    className?: string;
  }>;
}

const TRADE_PRESETS: TradeQuotePreset[] = [
  {
    id: "solar",
    label: "Solar Installer",
    business: "Helios Solar & Backup (Pty) Ltd",
    client: "M. van der Merwe",
    location: "Centurion, Gauteng",
    quoteNo: "QT-2026-014",
    statusTag: "Paid",
    Icon: SunHorizon,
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
    statusTag: "Paid",
    Icon: Lightning,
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
    statusTag: "Accepted",
    Icon: Drop,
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
    statusTag: "Converted",
    Icon: HardHat,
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
    statusTag: "Paid",
    Icon: Briefcase,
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
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [convertedMap, setConvertedMap] = useState<Record<string, boolean>>({});
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const mobileTrackRef = useRef<HTMLDivElement | null>(null);
  const [mobileDot, setMobileDot] = useState<number>(0);

  const preset = TRADE_PRESETS[activeIndex] ?? TRADE_PRESETS[0];
  const converted = Boolean(convertedMap[preset.id]);

  // Desktop auto-advance every 4.5s unless paused or hovered
  useEffect(() => {
    if (isPaused || isHovered) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % TRADE_PRESETS.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isPaused, isHovered]);

  function toggleConvert(id: string) {
    setIsPaused(true);
    setConvertedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function handleMobileScroll() {
    const el = mobileTrackRef.current;
    if (!el) return;
    const cardWidth = el.firstElementChild?.clientWidth ?? 300;
    const idx = Math.round(el.scrollLeft / (cardWidth + 16));
    setMobileDot(Math.max(0, Math.min(TRADE_PRESETS.length - 1, idx)));
  }

  function scrollToMobileCard(idx: number) {
    const el = mobileTrackRef.current;
    if (!el) return;
    const cardWidth = el.firstElementChild?.clientWidth ?? 300;
    el.scrollTo({ left: idx * (cardWidth + 16), behavior: "smooth" });
    setMobileDot(idx);
  }

  const subtotal = preset.items.reduce((s, i) => s + i.qty * i.rate, 0);
  const vat = subtotal * 0.15;
  const total = subtotal + vat;
  const docNo = converted
    ? preset.quoteNo.replace("QT-", "INV-")
    : preset.quoteNo;

  const tickerItems = TRADE_PRESETS.map((t) => {
    const sub = t.items.reduce((s, i) => s + i.qty * i.rate, 0);
    return {
      id: t.id,
      doc: t.quoteNo.replace("QT-", t.statusTag === "Accepted" ? "QT-" : "INV-"),
      business: t.business,
      total: formatZar(sub * 1.15),
      status: t.statusTag,
      Icon: t.Icon,
    };
  });

  return (
    <div className="space-y-6">
      {/* ================= DESKTOP: Auto-Sliding Carousel + Progress Pills ================= */}
      <div
        className="hidden md:block space-y-5"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {TRADE_PRESETS.map((t, idx) => {
              const isActive = idx === activeIndex;
              const TradeIcon = t.Icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveIndex(idx);
                    setIsPaused(true);
                  }}
                  className={`relative overflow-hidden inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                    isActive
                      ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                  }`}
                >
                  <TradeIcon
                    size={15}
                    weight="duotone"
                    className={isActive ? "text-sky-300" : "text-[#0284c7]"}
                  />
                  <span>{t.label}</span>
                  {isActive && !isPaused && !isHovered && (
                    <span
                      key={`prog-${activeIndex}`}
                      className="animate-pill-progress absolute bottom-0 left-0 right-0 h-0.5 bg-sky-400"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
            title={isPaused ? "Resume auto-slide" : "Pause auto-slide"}
          >
            {isPaused ? (
              <>
                <Play size={12} weight="fill" className="text-[#0284c7]" />
                <span>Play</span>
              </>
            ) : (
              <>
                <Pause size={12} weight="fill" className="text-slate-500" />
                <span>Auto-sliding</span>
              </>
            )}
          </button>
        </div>

        {/* Animated Sliding Desktop Card */}
        <div
          key={preset.id}
          className="animate-doc-slide overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_50px_-20px_rgba(15,23,42,0.12)]"
        >
          {/* Top Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3">
            <div className="flex items-center gap-2.5">
              <span
                className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold uppercase transition-colors ${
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
              <span className="text-xs text-slate-500">
                &bull; {preset.business}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleConvert(preset.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  converted
                    ? "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    : "bg-[#0284c7] text-white shadow-xs hover:bg-[#0369a1]"
                }`}
              >
                <ArrowsLeftRight size={14} weight="bold" />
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
                <ArrowRight size={12} weight="bold" />
              </Link>
            </div>
          </div>

          {/* Document Body */}
          <div className="grid gap-6 p-6 lg:grid-cols-12">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Prepared For
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-slate-900">
                    {preset.client}
                  </p>
                  <p className="text-xs text-slate-500">{preset.location}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Status
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-[#065f46]">
                    <CheckCircle size={15} weight="fill" />
                    <span>
                      {converted
                        ? "Converted to Tax Invoice • Ready for Payment"
                        : "Quote Accepted • Ready to Convert"}
                    </span>
                  </p>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-3.5 py-2.5">Materials &amp; Labour</th>
                      <th className="px-3 py-2.5 text-right">Qty</th>
                      <th className="px-3 py-2.5 text-right">Amount</th>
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
                <div className="animate-doc-slide rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-[11px] text-[#065f46] space-y-1.5">
                  <p className="font-bold flex items-center gap-1.5">
                    <Bank size={15} weight="duotone" />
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
                    <PaperPlaneTilt size={15} weight="duotone" />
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

        {/* Continuous Sliding Document Ticker Strip */}
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white py-2.5">
          <div className="animate-marquee gap-4 px-2">
            {[...tickerItems, ...tickerItems].map((item, idx) => {
              const TickerIcon = item.Icon;
              return (
                <div
                  key={`${item.id}-${idx}`}
                  className="inline-flex shrink-0 items-center gap-2.5 rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-1.5 text-xs"
                >
                  <TickerIcon
                    size={15}
                    weight="duotone"
                    className="text-[#0284c7]"
                  />
                  <span className="font-mono text-[11px] font-bold text-slate-800">
                    #{item.doc}
                  </span>
                  <span className="text-slate-500">{item.business}</span>
                  <span className="font-mono font-bold text-slate-900">
                    {item.total}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-[#065f46]">
                    {item.status}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ================= MOBILE: Touch-Friendly Snap-Swipe Card Deck ================= */}
      <div className="block md:hidden space-y-3">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
          <span>Swipe cards to explore industries</span>
          <span className="font-mono font-bold text-slate-700">
            {mobileDot + 1} / {TRADE_PRESETS.length}
          </span>
        </div>

        <div
          ref={mobileTrackRef}
          onScroll={handleMobileScroll}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 -mx-4 px-4"
        >
          {TRADE_PRESETS.map((t) => {
            const TradeIcon = t.Icon;
            const isConv = Boolean(convertedMap[t.id]);
            const sub = t.items.reduce((s, i) => s + i.qty * i.rate, 0);
            const tot = sub * 1.15;
            const dNo = isConv ? t.quoteNo.replace("QT-", "INV-") : t.quoteNo;
            return (
              <div
                key={t.id}
                className="w-[86vw] max-w-[340px] shrink-0 snap-center rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-800">
                      <TradeIcon
                        size={14}
                        weight="duotone"
                        className="text-[#0284c7]"
                      />
                      <span>{t.label}</span>
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        isConv
                          ? "bg-emerald-100 text-[#065f46]"
                          : "bg-sky-100 text-[#0369a1]"
                      }`}
                    >
                      {isConv ? "TAX INVOICE" : "QUOTATION"} #{dNo}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      {t.business}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      For {t.client} &bull; {t.location}
                    </p>
                  </div>

                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/70 px-3">
                    {t.items.map((item) => (
                      <div
                        key={item.desc}
                        className="flex items-center justify-between gap-2 py-2 text-[11px]"
                      >
                        <span className="truncate font-medium text-slate-700">
                          {item.desc}
                        </span>
                        <span className="shrink-0 font-mono font-bold text-slate-900">
                          {formatZar(item.qty * item.rate)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 border-t border-slate-100 pt-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-semibold text-slate-500">
                      {isConv ? "Total Due (incl. VAT)" : "Quoted (incl. VAT)"}
                    </span>
                    <span className="font-mono text-base font-extrabold text-slate-900">
                      {formatZar(tot)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleConvert(t.id)}
                    className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                      isConv
                        ? "border border-emerald-200 bg-emerald-50 text-[#065f46]"
                        : "bg-[#0284c7] text-white"
                    }`}
                  >
                    <ArrowsLeftRight size={14} weight="bold" />
                    <span>
                      {isConv
                        ? "Converted to Invoice • Tap to Reset"
                        : "1-Click Convert to Invoice"}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Mobile Dot Indicators */}
        <div className="flex items-center justify-center gap-1.5">
          {TRADE_PRESETS.map((t, idx) => (
            <button
              key={t.id}
              type="button"
              onClick={() => scrollToMobileCard(idx)}
              aria-label={`View ${t.label} example`}
              className={`h-1.5 rounded-full transition-all ${
                mobileDot === idx ? "w-6 bg-[#0284c7]" : "w-1.5 bg-slate-300"
              }`}
            />
          ))}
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
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-[#065f46]">
          <ChartBar size={14} weight="duotone" />
          <span>Auto Overdue Reminders ON</span>
        </span>
      </div>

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
