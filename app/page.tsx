import React, { Suspense } from "react";
import Link from "next/link";
import {
  Show,
  SignInButton,
  SignUpButton,
  UserButton,
} from "@clerk/nextjs";
import {
  ArrowRight,
  BellRing,
  BookText,
  Check,
  CheckCircle2,
  ChevronDown,
  Crown,
  FileCheck2,
  FileText,
  Landmark,
  Layers,
  MessageCircle,
  Minus,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { RobQTechLogo } from "@/components/RobQTechLogo";
import {
  DesktopNavLinks,
  MobileStickyNavStrip,
} from "@/components/LandingNavLinks";
import { HeroTemplateShowcase } from "@/components/landing/HeroTemplateShowcase";
import { TemplateGallery } from "@/components/landing/TemplateGallery";

const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "RobQTech Solutions",
  alternateName: ["RobQTech", "robqtech.co.za"],
  url: "https://robqtech.co.za/",
};

const SOFTWARE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "RobQTech Billing",
  alternateName: ["RobQTech Invoicing", "RobQTech Invoice App"],
  description:
    "Send A4 quotes and 15% SARS VAT invoices on WhatsApp in 15 seconds. Built for South African contractors, electricians, plumbers, solar installers, builders, and freelancers.",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  url: "https://invoice.robqtech.co.za/",
  publisher: {
    "@type": "Organization",
    name: "RobQTech Solutions",
    url: "https://robqtech.co.za/",
    telephone: "+27 79 174 0427",
  },
  audience: {
    "@type": "Audience",
    audienceType:
      "Contractors, Electricians, Plumbers, Solar Installers, Builders, Handymen, Freelancers, and South African Small Businesses",
  },
  offers: [
    { "@type": "Offer", price: "0", priceCurrency: "ZAR", name: "Free" },
    {
      "@type": "Offer",
      price: "29.99",
      priceCurrency: "ZAR",
      name: "Standard",
    },
    { "@type": "Offer", price: "89.99", priceCurrency: "ZAR", name: "Pro" },
  ],
};

const CAPABILITIES = [
  "ZAR Native Pricing",
  "15% SARS VAT Toggle",
  "EFT & PayShap Details",
  "PayFast Payment Links",
  "WhatsApp-First Sharing",
];

const BEFORE_ITEMS = [
  "Re-typing client details and line items inside Canva for every job",
  "Manual VAT calculations in Excel that drift by a cent on discounts",
  "Free invoicing tools that cap your client list or add forced watermarks",
  "Switching between WhatsApp, email, and PDFs to see who actually paid",
  "Chasing overdue EFTs manually every Friday afternoon",
];

const AFTER_ITEMS = [
  "Four brand-grade A4 templates ready to switch in one click",
  "Exact 15% SARS VAT toggling with Tax Invoice wording handled automatically",
  "Send quotes on WhatsApp in 15 seconds and convert approved quotes in one tap",
  "EFT, PayShap ID, and PayFast links displayed cleanly on every document",
  "One calm dashboard showing Paid, Pending, and Overdue with auto reminders",
];

const BENTO_FEATURES = [
  {
    icon: BookText,
    title: "Scope & Terms Library",
    desc: "Save standard labour scopes, exclusions, and payment terms once so every quote and invoice stays consistent and fast to send.",
  },
  {
    icon: Layers,
    title: "Deposits & Milestone Billing",
    desc: "Turn approved quotes into a single 100% invoice, a 50/50 deposit pair, or milestone stages with clear balance summaries.",
  },
  {
    icon: FileCheck2,
    title: "Online Quote Approval",
    desc: "Share a hosted link where clients review and approve quotations with zero login required—then convert to an invoice in one tap.",
  },
  {
    icon: Landmark,
    title: "SA EFT, PayShap & PayFast",
    desc: "Present FNB, Capitec, Standard Bank, or any SA bank account alongside your PayShap ID and PayFast subscription or Pay Now links.",
  },
  {
    icon: BellRing,
    title: "Automated Overdue Follow-Ups",
    desc: "Daily checks mark past-due invoices Overdue and send polite Resend follow-up reminders on Pro so you get paid without chasing.",
  },
  {
    icon: SlidersHorizontal,
    title: "Quick Mode & Service Mode",
    desc: "Use the guided 4-step phone flow for 15-second trades quotes, or expand into Full Editor for PO numbers, discounts, and detailed line items.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Set your brand & template once",
    desc: "Upload your logo, pick one of four A4 templates, add your VAT number, and save your EFT or PayShap details to your account.",
  },
  {
    step: "02",
    title: "Draft a quote or invoice in seconds",
    desc: "Add line items, toggle 15% SARS VAT on or off, and watch the live A4 preview update in real time on phone or desktop.",
  },
  {
    step: "03",
    title: "Share on WhatsApp, get approved & get paid",
    desc: "Export a clean A4 PDF directly to WhatsApp or share a live hosted link on Pro—then track Paid, Pending, and Overdue in one dashboard.",
  },
];

const FAQS = [
  {
    q: "Does it handle both 15% SARS VAT and non-VAT businesses?",
    a: "Yes. Toggle VAT registration off for clean non-VAT invoices, or switch it on to automatically display Tax Invoice wording, seller and client VAT numbers, VAT-exclusive subtotals, 15% VAT, and the SARS R5,000 full tax invoice rule.",
  },
  {
    q: "Can RobQTech Billing replace Canva and Zoho Invoice for daily billing?",
    a: "Yes. You get four clean, brand-grade A4 templates with live accent colors and your logo, paired with client directories, quote-to-invoice conversion, and payment status tracking—so you never rebuild invoices by hand in Canva.",
  },
  {
    q: "How do deposits and milestone invoices work?",
    a: "You can issue full 100% invoices or structure deposits and milestone billing linked to an accepted quote, keeping contract totals, amounts paid, and remaining balances transparent for South African property and project clients.",
  },
  {
    q: "What is the difference between SA EFT / PayShap and PayFast?",
    a: "Every invoice can display your own South African bank EFT details and PayShap ID at zero gateway fee. RobQTech Billing Standard and Pro subscriptions are processed securely via PayFast, and Pro users can embed Pay Now links on client invoices.",
  },
  {
    q: "Are my saved invoices and clients safe on the Free plan or after a trial?",
    a: "Yes. If a 7-day Pro trial ends, your saved invoices, quotes, clients, and PDFs remain completely intact. Automated follow-ups, intake links, Pay Now links, and API keys simply pause until you choose Standard or Pro.",
  },
  {
    q: "Do I own my business and client data?",
    a: "Yes. Your records are stored strictly under your authenticated account in Neon PostgreSQL, isolated per user, and accessible anytime. RobQTech Solutions complies with South African POPIA principles and never sells client lists.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_JSON_LD) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(SOFTWARE_JSON_LD) }}
      />

      {/* 1. Sticky Minimal White Header */}
      <header className="relative z-40 border-b border-slate-200 bg-white/95 backdrop-blur md:sticky md:top-0">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label="RobQTech Billing Home" className="shrink-0">
            <RobQTechLogo compactMobile showSubtext={false} />
          </Link>

          <DesktopNavLinks />

          <div className="flex shrink-0 items-center gap-2">
            <Suspense fallback={null}>
              <Show when="signed-out">
                <SignInButton mode="modal">
                  <button
                    type="button"
                    className="inline-flex h-9 items-center rounded-md px-3 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
                  >
                    Sign in
                  </button>
                </SignInButton>
                <SignUpButton mode="modal">
                  <button
                    type="button"
                    className="inline-flex h-9 items-center rounded-md bg-[#1a73e8] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#1557b0]"
                  >
                    Start Free
                  </button>
                </SignUpButton>
              </Show>
              <Show when="signed-in">
                <Link
                  href="/app"
                  className="inline-flex h-9 items-center rounded-md bg-[#1a73e8] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#1557b0]"
                >
                  Open Workspace
                </Link>
                <div className="flex h-9 w-9 items-center justify-center">
                  <UserButton />
                </div>
              </Show>
            </Suspense>
          </div>
        </div>
      </header>

      <MobileStickyNavStrip />

      {/* 2. Deep Obsidian Hero + Rising Live Interactive A4 Showcase */}
      <section className="relative overflow-hidden bg-[#070b14] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 68% 48% at 50% 0%, rgba(59,130,246,0.22), rgba(7,11,20,0) 70%)",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-4 pb-44 pt-16 text-center sm:px-6 sm:pb-52 sm:pt-24">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-300">
            <span>Built for South African businesses</span>
          </div>

          <h1 className="font-display mx-auto mt-6 max-w-4xl text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[58px]">
            Professional quotes and SARS-ready invoices,{" "}
            <span className="text-[#60a5fa]">
              sent on WhatsApp in 15 seconds.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Replace manual Canva layouts and capped invoice tools. Create crisp
            A4 quotes and 15% VAT tax invoices on your phone, include EFT and
            PayShap details, and track every payment in one calm workspace.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Suspense fallback={null}>
              <Show when="signed-out">
                <SignUpButton mode="modal">
                  <button
                    type="button"
                    className="inline-flex h-12 items-center gap-2 rounded-md bg-[#1a73e8] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#1557b0]"
                  >
                    <span>Create Free Account</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </SignUpButton>
              </Show>
              <Show when="signed-in">
                <Link
                  href="/app"
                  className="inline-flex h-12 items-center gap-2 rounded-md bg-[#1a73e8] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#1557b0]"
                >
                  <span>Open Free Workspace</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
              </Show>
            </Suspense>

            <a
              href="#templates"
              className="inline-flex h-12 items-center gap-2 rounded-md border border-slate-700 bg-white/5 px-6 text-sm font-semibold text-slate-100 transition-colors hover:bg-white/10"
            >
              <span>Explore Templates</span>
            </a>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-400">
            {[
              "Free R0 forever",
              "No credit card required",
              "Saved invoices stay intact",
            ].map((point) => (
              <span key={point} className="inline-flex items-center gap-1.5">
                <Check
                  className="h-3.5 w-3.5 text-emerald-400"
                  strokeWidth={2}
                />
                <span>{point}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Rising White Product Frame Straddling the Dark-to-Light Seam */}
      <div className="relative z-10 mx-auto -mt-36 max-w-6xl px-4 sm:-mt-44 sm:px-6">
        <HeroTemplateShowcase />
      </div>

      {/* 3. South African Capability Strip */}
      <section className="mt-14 border-y border-slate-200 bg-slate-50/70">
        <div className="mx-auto grid max-w-6xl grid-cols-2 divide-slate-200 px-4 sm:grid-cols-3 sm:px-6 lg:grid-cols-5 lg:divide-x">
          {CAPABILITIES.map((label) => (
            <div
              key={label}
              className="flex items-center justify-center gap-2 px-3 py-4 text-center text-xs font-semibold text-slate-700"
            >
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-[#1a73e8]"
                strokeWidth={1.75}
              />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Signature Interactive 4-Template Gallery */}
      <section
        id="templates"
        className="scroll-mt-16 bg-white py-20 sm:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1a73e8]">
              A4 Document Templates
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              Brand-grade A4 templates built to replace manual Canva layouts.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Pick a layout, apply your brand accent, and preview Quote, Deposit
              Invoice, and SARS Tax Invoice modes live before writing a single
              document.
            </p>
          </div>

          <div className="mt-12">
            <TemplateGallery />
          </div>
        </div>
      </section>

      {/* 5. Before vs. After Comparison Grid */}
      <section
        id="compare"
        className="border-t border-slate-200 bg-slate-50 py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1a73e8]">
              Why Switch
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              One focused workflow instead of juggling three tools.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
            <div className="flex h-full flex-col rounded-lg border border-slate-200 bg-white p-6 sm:p-7">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Minus className="h-4 w-4 text-slate-400" strokeWidth={1.75} />
                <span>Manual Canva + Capped Tools</span>
              </div>
              <ul className="mt-5 space-y-3.5 text-sm text-slate-600">
                {BEFORE_ITEMS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <X
                      className="mt-0.5 h-4 w-4 shrink-0 text-rose-500"
                      strokeWidth={1.75}
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex h-full flex-col rounded-lg border border-[#1a73e8] bg-white p-6 ring-1 ring-[#1a73e8]/15 sm:p-7">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1a73e8]">
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                <span>RobQTech Billing</span>
              </div>
              <ul className="mt-5 space-y-3.5 text-sm font-medium text-slate-800">
                {AFTER_ITEMS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#1a73e8]"
                      strokeWidth={2}
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Balanced 3x2 Feature Bento Grid */}
      <section
        id="features"
        className="scroll-mt-16 border-t border-slate-200 bg-white py-20 sm:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1a73e8]">
              Core Capabilities
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              Built for contractors, electricians, plumbers, solar teams, and
              service businesses.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">
            {BENTO_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="flex h-full flex-col rounded-lg border border-slate-200 bg-white p-6 transition-colors hover:border-slate-300"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-700">
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <h3 className="font-display mt-4 text-base font-bold text-slate-950">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Deep Obsidian Contrast Band — 3-Step Workflow */}
      <section
        id="workflow"
        className="scroll-mt-16 bg-[#070b14] py-20 text-white sm:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-400">
              How It Works
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              From client request to paid invoice in three calm steps.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 items-stretch gap-px overflow-hidden rounded-lg border border-slate-800 bg-slate-800 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="flex h-full flex-col bg-[#0c1220] p-7"
              >
                <span className="font-mono text-xs font-semibold tracking-wider text-blue-400">
                  {item.step}
                </span>
                <h3 className="font-display mt-4 text-lg font-bold text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Simple Transparent ZAR Pricing (3 Live Tiers Matching PayFast) */}
      <section
        id="pricing"
        className="scroll-mt-16 border-t border-slate-200 bg-white py-20 sm:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1a73e8]">
              Simple ZAR Pricing
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              Start free. Upgrade only when it pays for itself.
            </h2>
            <p className="mt-3 text-sm text-slate-600">
              Cancel anytime. Your saved clients, invoices, quotes, and PDFs
              stay intact even after a trial ends.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
            {/* Free */}
            <div className="flex h-full flex-col rounded-lg border border-slate-200 bg-white p-6">
              <div>
                <div className="flex items-center gap-2.5">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-700">
                    <FileText className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-950">
                    Free
                  </h3>
                </div>
                <p className="font-display mt-5 text-3xl font-bold tabular-nums text-slate-950">
                  R0
                  <span className="ml-1.5 text-xs font-medium text-slate-500">
                    / forever
                  </span>
                </p>
                <p className="mt-1.5 text-xs text-slate-500">
                  For solo trades and freelancers getting started
                </p>
                <ul className="mt-6 space-y-2.5 text-xs text-slate-600">
                  {[
                    "Unlimited A4 PDF & WhatsApp exports",
                    "Quotations, Invoices & 15% SARS VAT",
                    "Business Profile & EFT/PayShap sync",
                    "Up to 5 cloud-saved documents",
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400"
                        strokeWidth={2}
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/app"
                className="mt-auto pt-6 inline-flex w-full"
              >
                <span className="inline-flex h-10 w-full items-center justify-center rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-50">
                  Start Free
                </span>
              </Link>
            </div>

            {/* Standard */}
            <div className="flex h-full flex-col rounded-lg border-2 border-[#1a73e8] bg-white p-6">
              <div>
                <div className="flex items-center gap-2.5">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-blue-50 text-[#1a73e8]">
                    <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-950">
                    Standard
                  </h3>
                </div>
                <p className="font-display mt-5 text-3xl font-bold tabular-nums text-slate-950">
                  R29.99
                  <span className="ml-1 text-xs font-medium text-slate-500">
                    / mo
                  </span>
                </p>
                <p className="mt-1.5 text-xs text-slate-500">
                  White-label PDFs, quotes, and client directory
                </p>
                <ul className="mt-6 space-y-2.5 text-xs font-medium text-slate-700">
                  {[
                    "Unlimited cloud-saved quotes & invoices",
                    "Client Directory & Intake Links",
                    "1-Click Quote to Invoice conversion",
                    "Remove RobQTech branding footer",
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1a73e8]"
                        strokeWidth={2}
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-auto pt-6">
                <Suspense fallback={null}>
                  <Show when="signed-out">
                    <SignUpButton
                      mode="modal"
                      forceRedirectUrl="/dashboard/account?plan=STANDARD"
                    >
                      <button
                        type="button"
                        className="inline-flex h-10 w-full items-center justify-center rounded-md bg-[#1a73e8] text-xs font-semibold text-white transition-colors hover:bg-[#1557b0]"
                      >
                        Choose Standard — R29.99/mo
                      </button>
                    </SignUpButton>
                  </Show>
                  <Show when="signed-in">
                    <Link
                      href="/dashboard/account?plan=STANDARD"
                      className="inline-flex h-10 w-full items-center justify-center rounded-md bg-[#1a73e8] text-xs font-semibold text-white transition-colors hover:bg-[#1557b0]"
                    >
                      Choose Standard — R29.99/mo
                    </Link>
                  </Show>
                </Suspense>
              </div>
            </div>

            {/* Pro */}
            <div className="relative flex h-full flex-col rounded-lg border border-slate-800 bg-[#070b14] p-6 text-white">
              <span className="absolute -top-2.5 right-5 rounded-full bg-[#1a73e8] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                7-Day Free Trial
              </span>
              <div>
                <div className="flex items-center gap-2.5">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-blue-500/15 text-blue-400">
                    <Crown className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <h3 className="font-display text-base font-bold text-white">
                    Pro
                  </h3>
                </div>
                <p className="font-display mt-5 text-3xl font-bold tabular-nums text-white">
                  R89.99
                  <span className="ml-1 text-xs font-medium text-slate-400">
                    / mo
                  </span>
                </p>
                <p className="mt-1.5 text-xs text-slate-400">
                  Full automation and receivables tracking
                </p>
                <ul className="mt-6 space-y-2.5 text-xs text-slate-200">
                  {[
                    "Everything in Standard",
                    "Automated email delivery & hosted links",
                    "Daily automated overdue follow-up emails",
                    "Embedded Pay Now links & custom domain",
                    "External platform REST API keys",
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-400"
                        strokeWidth={2}
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-auto pt-6">
                <Suspense fallback={null}>
                  <Show when="signed-out">
                    <SignUpButton
                      mode="modal"
                      forceRedirectUrl="/dashboard/account?plan=PRO"
                    >
                      <button
                        type="button"
                        className="inline-flex h-10 w-full items-center justify-center rounded-md bg-[#1a73e8] text-xs font-semibold text-white transition-colors hover:bg-[#1557b0]"
                      >
                        Start 7-Day Free Pro Trial
                      </button>
                    </SignUpButton>
                  </Show>
                  <Show when="signed-in">
                    <Link
                      href="/dashboard/account?plan=PRO"
                      className="inline-flex h-10 w-full items-center justify-center rounded-md bg-[#1a73e8] text-xs font-semibold text-white transition-colors hover:bg-[#1557b0]"
                    >
                      Upgrade / Manage Pro
                    </Link>
                  </Show>
                </Suspense>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9. FAQ Accordion */}
      <section
        id="faq"
        className="scroll-mt-16 border-t border-slate-200 bg-slate-50 py-20"
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1a73e8]">
            Questions &amp; Answers
          </p>
          <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-slate-950">
            Everything you need to know before starting.
          </h2>

          <div className="mt-8 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            {FAQS.map((item) => (
              <details key={item.q} className="group p-5 sm:p-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
                  <span>{item.q}</span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 group-open:rotate-180"
                    strokeWidth={1.75}
                  />
                </summary>
                <p className="mt-3 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 10. Obsidian Closing CTA Band */}
      <section className="bg-[#070b14] py-20 text-white">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Send your next quote on WhatsApp in 15 seconds.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
            Start on the Free R0 plan with zero card required. Upgrade via
            PayFast only when you want white-label branding and automation.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Suspense fallback={null}>
              <Show when="signed-out">
                <SignUpButton mode="modal">
                  <button
                    type="button"
                    className="inline-flex h-11 items-center gap-2 rounded-md bg-[#1a73e8] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#1557b0]"
                  >
                    <span>Create Free Account</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </SignUpButton>
              </Show>
              <Show when="signed-in">
                <Link
                  href="/app"
                  className="inline-flex h-11 items-center gap-2 rounded-md bg-[#1a73e8] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#1557b0]"
                >
                  <span>Open Free Workspace</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
              </Show>
            </Suspense>

            <Link
              href="/app"
              className="inline-flex h-11 items-center gap-2 rounded-md border border-slate-700 bg-white/5 px-6 text-sm font-semibold text-slate-100 transition-colors hover:bg-white/10"
            >
              <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
              <span>Open Free Invoice Tool</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-200 bg-white py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="space-y-1">
            <p className="font-semibold text-slate-900">
              RobQTech Billing &middot; Built by{" "}
              <a
                href="https://robqtech.co.za"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-slate-300 underline-offset-2 hover:text-slate-950"
              >
                RobQTech Solutions
              </a>
            </p>
            <p>
              <a
                href="mailto:robqtech@gmail.com"
                className="hover:text-slate-950 hover:underline"
              >
                robqtech@gmail.com
              </a>{" "}
              &middot; +27 79 174 0427 &middot; South Africa
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-medium text-slate-600">
            <Link href="/app" className="hover:text-slate-950">
              Invoice &amp; Quote Tool
            </Link>
            <Link href="/dashboard" className="hover:text-slate-950">
              Dashboard
            </Link>
            <Link href="/terms" className="hover:text-slate-950">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-slate-950">
              Privacy &amp; POPIA
            </Link>
            <Link href="/refunds" className="hover:text-slate-950">
              Refunds
            </Link>
            <Link href="/cookies" className="hover:text-slate-950">
              Cookies
            </Link>
            <a
              href="https://robqtech.co.za/ticket"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-950"
            >
              Help &amp; Support
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
