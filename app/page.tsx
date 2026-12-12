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
  Bank,
  BellRinging,
  Briefcase,
  CheckCircle,
  CrownSimple,
  FileText,
  HardHat,
  Lightning,
  LinkSimple,
  ArrowsLeftRight,
  Receipt,
  ShieldCheck,
  WhatsappLogo,
} from "@phosphor-icons/react/dist/ssr";
import { RobQTechLogo } from "@/components/RobQTechLogo";
import { HeroMiniInvoice } from "@/components/HeroMiniInvoice";
import {
  DashboardShowcase,
  QuotationsShowcase,
} from "@/components/LandingShowcases";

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
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  url: "https://invoice.robqtech.co.za/",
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

const JOURNEY_STEPS = [
  {
    step: "01",
    title: "Client fills your live Intake Link",
    desc: "Share your personal /intake link on WhatsApp. Clients enter their own company, address & VAT# in 15 seconds—no back-and-forth typing.",
  },
  {
    step: "02",
    title: "Send a clean A4 Quotation",
    desc: "Itemise labour, materials, call-out fees, and 15% SARS VAT. Share the crisp A4 PDF straight to WhatsApp or email.",
  },
  {
    step: "03",
    title: "Convert quote to invoice in 1 click",
    desc: "When the client says yes, convert the accepted quotation into a Tax Invoice instantly—with your EFT & PayShap details attached.",
  },
  {
    step: "04",
    title: "Track & chase overdue automatically",
    desc: "Monitor Pending, Overdue, and Collected cashflow in your Dashboard while automated reminders follow up on late payments.",
  },
];

const FEATURES = [
  {
    icon: ArrowsLeftRight,
    title: "1-Click Quote to Invoice",
    desc: "Stop re-typing accepted quotes. Convert any quotation into a numbered Tax Invoice with one click inside your Dashboard.",
  },
  {
    icon: LinkSimple,
    title: "Live Client Intake URL",
    desc: "Send your personal /intake link on WhatsApp. Clients fill in their own billing & VAT details once—and you get notified immediately.",
  },
  {
    icon: WhatsappLogo,
    title: "Mobile-First WhatsApp PDFs",
    desc: "Create, preview, and share crisp A4 PDFs directly from your phone via WhatsApp or email—built for business owners on the move.",
  },
  {
    icon: Receipt,
    title: "15% SARS VAT Compliance",
    desc: "Toggle VAT registration on or off. Automatically switches to Tax Invoice, calculates 15% VAT, and flags the R5,000 Full Tax Invoice rule.",
  },
  {
    icon: BellRinging,
    title: "Automated Overdue Follow-Ups",
    desc: "Daily checks mark past-due invoices Overdue and send polite follow-up emails automatically so you get paid without awkward chasing.",
  },
  {
    icon: Bank,
    title: "SA EFT, PayShap & API",
    desc: "Display your bank, branch code, PayShap ID, and reference on every PDF—plus REST API keys on Pro for external portals.",
  },
];

const INDUSTRIES = [
  {
    icon: Lightning,
    title: "Electricians & Solar Installers",
    desc: "Quote inverters, panels, DB boards, CoC certificates, and labour clearly. Collect deposits faster and convert approved quotes to final invoices.",
  },
  {
    icon: HardHat,
    title: "Plumbers, Builders & Contractors",
    desc: "Send professional estimates from site on your phone. Let clients fill their own address via Intake Link while you focus on the job.",
  },
  {
    icon: Briefcase,
    title: "Freelancers & Growing SMBs",
    desc: "Issue white-label Tax Invoices, track business expenses, view monthly Revenue vs Receipts, and automate overdue payment reminders.",
  },
];

const FAQS = [
  {
    q: "Can I create both Quotations and Tax Invoices?",
    a: "Yes. You can switch between Quotation, Invoice, and SARS-compliant 15% VAT Tax Invoice in the workspace, and convert any accepted Quotation into an Invoice in one click from your Dashboard.",
  },
  {
    q: "Does it work if I am not VAT registered?",
    a: "Yes. Simply leave the 15% VAT toggle off and RobQTech Billing formats your document as a clean Invoice or Quotation without charging VAT. Turn it on anytime if your business is VAT registered.",
  },
  {
    q: "How do South African clients pay me?",
    a: "Every invoice includes a clean South African EFT & PayShap block (Bank, Account Number, Branch Code, PayShap ID, and Invoice Reference). On Pro, you can also embed a Pay Now link on your hosted invoice page.",
  },
  {
    q: "Can I try it without creating an account first?",
    a: "Yes. Click 'Try free without an account' to open the live A4 editor and download PDFs immediately. When you're ready to save to the cloud, convert quotes, or automate reminders, sign up free in seconds.",
  },
  {
    q: "What happens if I cancel the 7-day Pro free trial?",
    a: "You can cancel anytime in one click from Account & Plan before your trial ends and you will not be billed. Your saved invoices, clients, and PDFs stay safe on the Free tier.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#fafbfc] text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_JSON_LD) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(SOFTWARE_JSON_LD) }}
      />

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="shrink-0">
            <RobQTechLogo showSubtext={false} />
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-semibold text-slate-600 md:flex">
            <a href="#quotations" className="hover:text-slate-950 transition">
              Quotations
            </a>
            <a href="#invoicing" className="hover:text-slate-950 transition">
              Invoicing
            </a>
            <a href="#features" className="hover:text-slate-950 transition">
              Features
            </a>
            <a href="#pricing" className="hover:text-slate-950 transition">
              Pricing
            </a>
            <a href="#faq" className="hover:text-slate-950 transition">
              FAQ
            </a>
            <Link href="/app" className="text-[#0369a1] hover:underline">
              Free Tool
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Suspense fallback={null}>
              <Show when="signed-out">
                <SignInButton mode="modal" forceRedirectUrl="/dashboard">
                  <button
                    type="button"
                    className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Sign in
                  </button>
                </SignInButton>
                <SignUpButton mode="modal" forceRedirectUrl="/app">
                  <button
                    type="button"
                    className="rounded-lg bg-slate-950 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#0284c7]"
                  >
                    Get started
                  </button>
                </SignUpButton>
              </Show>
              <Show when="signed-in">
                <Link
                  href="/dashboard"
                  className="hidden rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
                >
                  Dashboard
                </Link>
                <Link
                  href="/app"
                  className="rounded-lg bg-[#0284c7] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#0369a1]"
                >
                  Open Workspace
                </Link>
                <UserButton />
              </Show>
            </Suspense>
          </div>
        </div>

        {/* Mobile Quick Navigation Strip */}
        <nav className="flex items-center gap-4 overflow-x-auto border-t border-slate-100 px-4 py-2 text-xs font-semibold text-slate-600 md:hidden">
          <a href="#quotations" className="shrink-0 hover:text-slate-950">
            Quotations
          </a>
          <a href="#invoicing" className="shrink-0 hover:text-slate-950">
            Invoicing
          </a>
          <a href="#features" className="shrink-0 hover:text-slate-950">
            Features
          </a>
          <a href="#pricing" className="shrink-0 hover:text-slate-950">
            Pricing
          </a>
          <a href="#faq" className="shrink-0 hover:text-slate-950">
            FAQ
          </a>
          <Link href="/app" className="shrink-0 text-[#0369a1]">
            Free Tool
          </Link>
        </nav>
      </header>

      {/* Split Editorial Hero (statements.now-inspired) */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 lg:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0284c7]">
              Quotations &bull; Tax Invoices &bull; Collections for South Africa
            </p>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:leading-[1.06]">
              From quotation to paid invoice. Built for South African
              businesses.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
              Send crisp A4 quotations and SARS-compliant 15% VAT Tax Invoices
              on WhatsApp or email, convert accepted quotes in one click, and
              let automated reminders chase overdue EFT payments.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Suspense fallback={null}>
                <Show when="signed-out">
                  <SignUpButton mode="modal" forceRedirectUrl="/dashboard">
                    <button
                      type="button"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#0284c7] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0369a1]"
                    >
                      <span>Start 7-day free trial</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </SignUpButton>
                </Show>
                <Show when="signed-in">
                  <Link
                    href="/app"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0284c7] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0369a1]"
                  >
                    <span>Open Quote &amp; Invoice Workspace</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Show>
              </Suspense>

              <Link
                href="/app"
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                Try free, no account
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
              <span>Free tier: 5 cloud docs</span>
              <span>&bull;</span>
              <span>Standard R29.99/mo</span>
              <span>&bull;</span>
              <span>Pro R89.99/mo (Cancel anytime)</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroMiniInvoice />
          </div>
        </div>
      </section>

      {/* Top Free Trial CTA Banner (right below Hero) */}
      <section className="border-y border-slate-800 bg-slate-950 py-10 text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 px-4 sm:flex-row sm:items-center sm:px-6">
          <div className="max-w-xl">
            <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">
              Ready to send your next quote or invoice in 30 seconds?
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-300">
              Start free with no card required, or activate your 7-day Pro free
              trial and cancel anytime.
            </p>
          </div>
          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
            <Suspense fallback={null}>
              <Show when="signed-out">
                <SignUpButton mode="modal" forceRedirectUrl="/dashboard">
                  <button
                    type="button"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0284c7] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#0369a1] sm:w-auto"
                  >
                    <span>Start 7-Day Free Trial</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </SignUpButton>
              </Show>
              <Show when="signed-in">
                <Link
                  href="/app"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0284c7] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#0369a1] sm:w-auto"
                >
                  <span>Open Workspace</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Show>
            </Suspense>
            <a
              href="https://robqtech.co.za/ticket"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-900 sm:w-auto"
            >
              Contact Support
            </a>
          </div>
        </div>
      </section>

      {/* 4-Step Customer Journey */}
      <section
        id="how-it-works"
        className="border-t border-slate-200 bg-white py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0284c7]">
            Complete Workflow
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Enquiry to paid EFT—without spreadsheets or re-typing.
          </h2>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {JOURNEY_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5"
              >
                <span className="font-mono text-xs font-bold text-[#0284c7]">
                  {item.step}
                </span>
                <h3 className="mt-2 text-sm font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dedicated Quotations Showcase */}
      <section
        id="quotations"
        className="border-t border-slate-200 bg-[#fafbfc] py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0284c7]">
              Quotations &amp; Estimates
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              Quote jobs cleanly on site. Convert to an invoice in one click.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Select an industry below to see how electricians, solar
              installers, plumbers, contractors, and freelancers prepare
              itemised quotes and flip accepted quotes straight into Tax
              Invoices.
            </p>
          </div>

          <QuotationsShowcase />
        </div>
      </section>

      {/* Invoicing, Collections & Financial Reports Showcase */}
      <section
        id="invoicing"
        className="border-t border-slate-200 bg-white py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#065f46]">
                Invoicing &amp; Cashflow Visibility
              </p>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                Know who paid, who&apos;s overdue, and what&apos;s coming in.
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Every invoice is saved to your Dashboard with real-time
                receivables tracking, monthly Revenue vs Receipts charts,
                expense logging, and 0–90+ day aging buckets.
              </p>
              <ul className="space-y-2.5 text-xs font-medium text-slate-700 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle size={16} weight="fill" className="shrink-0 text-[#065f46]" />
                  <span>
                    SA EFT &amp; PayShap details auto-filled on every document
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle size={16} weight="fill" className="shrink-0 text-[#065f46]" />
                  <span>
                    Automated daily overdue detection &amp; polite follow-up
                    emails
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle size={16} weight="fill" className="shrink-0 text-[#065f46]" />
                  <span>
                    Shareable hosted invoice links with Pay Now
                  </span>
                </li>
              </ul>
              <div className="pt-2">
                <Link
                  href="/app"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0284c7] hover:underline"
                >
                  <span>Open the Invoice &amp; Quote Editor</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <DashboardShowcase />
            </div>
          </div>
        </div>
      </section>

      {/* Who It's For + Core Features */}
      <section
        id="features"
        className="border-t border-slate-200 bg-[#fafbfc] py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-14">
          {/* Industries */}
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0284c7]">
              Built for South African Teams
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              Practical for trades on site. Clean enough for client studios.
            </h2>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {INDUSTRIES.map((ind) => {
                const Icon = ind.icon;
                return (
                  <div
                    key={ind.title}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-900">
                      <Icon size={20} weight="duotone" />
                    </div>
                    <h3 className="mt-3 text-sm font-bold text-slate-900">
                      {ind.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {ind.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 6 Core Capabilities */}
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#065f46]">
              Platform Capabilities
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              Less admin. Faster collections.
            </h2>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => {
                const Icon = f.icon;
                return (
                  <div
                    key={f.title}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-[#0284c7]">
                      <Icon size={20} weight="duotone" />
                    </div>
                    <h3 className="mt-3 text-sm font-bold text-slate-900">
                      {f.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {f.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section
        id="pricing"
        className="border-t border-slate-200 bg-white py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0284c7]">
              Simple ZAR Pricing
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              Start free. Upgrade only when it pays for itself.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {/* Free */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
              <div>
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                    <FileText size={19} weight="duotone" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">Free</h3>
                </div>
                <p className="mt-3 font-mono text-3xl font-extrabold text-slate-900">
                  R0
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  For solo freelancers &amp; trades getting started
                </p>
                <ul className="mt-5 space-y-2.5 text-xs text-slate-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle size={16} weight="fill" className="shrink-0 text-slate-400" />
                    <span>Unlimited A4 PDF &amp; WhatsApp exports</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle size={16} weight="fill" className="shrink-0 text-slate-400" />
                    <span>Quotations, Invoices &amp; 15% SARS VAT</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle size={16} weight="fill" className="shrink-0 text-slate-400" />
                    <span>Business Profile &amp; EFT/PayShap sync</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle size={16} weight="fill" className="shrink-0 text-slate-400" />
                    <span>Up to 5 cloud-saved documents</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/app"
                className="mt-6 inline-flex w-full items-center justify-center rounded-xl border border-slate-300 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                Start Free
              </Link>
            </div>

            {/* Standard */}
            <div className="flex flex-col justify-between rounded-2xl border-2 border-[#0284c7] bg-sky-50/25 p-6">
              <div>
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-[#0284c7]">
                    <ShieldCheck size={19} weight="duotone" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">Standard</h3>
                </div>
                <p className="mt-3 font-mono text-3xl font-extrabold text-[#0369a1]">
                  R29.99
                  <span className="text-xs font-medium text-slate-500">/mo</span>
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  White-label PDFs, quotes &amp; client directory
                </p>
                <ul className="mt-5 space-y-2.5 text-xs font-medium text-slate-800">
                  <li className="flex items-center gap-2">
                    <CheckCircle size={16} weight="fill" className="shrink-0 text-[#0284c7]" />
                    <span>Unlimited cloud-saved quotes &amp; invoices</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle size={16} weight="fill" className="shrink-0 text-[#0284c7]" />
                    <span>Client Directory &amp; Intake Links</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle size={16} weight="fill" className="shrink-0 text-[#0284c7]" />
                    <span>1-Click Quote to Invoice conversion</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle size={16} weight="fill" className="shrink-0 text-[#0284c7]" />
                    <span>Remove RobQTech branding footer</span>
                  </li>
                </ul>
              </div>
              <Suspense fallback={null}>
                <Show when="signed-out">
                  <SignUpButton
                    mode="modal"
                    forceRedirectUrl="/dashboard/account?plan=STANDARD"
                  >
                    <button
                      type="button"
                      className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#0284c7] py-2.5 text-xs font-bold text-white hover:bg-[#0369a1]"
                    >
                      Choose Standard — R29.99/mo
                    </button>
                  </SignUpButton>
                </Show>
                <Show when="signed-in">
                  <Link
                    href="/dashboard/account?plan=STANDARD"
                    className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#0284c7] py-2.5 text-xs font-bold text-white hover:bg-[#0369a1]"
                  >
                    Choose Standard — R29.99/mo
                  </Link>
                </Show>
              </Suspense>
            </div>

            {/* Pro (Google-inspired Obsidian + Royal Blue #1a73e8) */}
            <div className="relative flex flex-col justify-between rounded-2xl border-2 border-[#1a73e8] bg-[#0b1120] p-6 text-white shadow-[0_20px_50px_-15px_rgba(26,115,232,0.28)]">
              <span className="absolute -top-3 right-5 rounded-full bg-[#1a73e8] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs">
                7-Day Free Trial
              </span>
              <div>
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1a73e8]/20 text-[#60a5fa]">
                    <CrownSimple size={19} weight="duotone" />
                  </div>
                  <h3 className="text-base font-bold text-white">Pro</h3>
                </div>
                <p className="mt-3 font-mono text-3xl font-extrabold text-white">
                  R89.99
                  <span className="text-xs font-medium text-slate-400">/mo</span>
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  Full automation &amp; receivables tracking
                </p>
                <ul className="mt-5 space-y-2.5 text-xs font-medium text-slate-200">
                  <li className="flex items-center gap-2">
                    <CheckCircle size={16} weight="fill" className="shrink-0 text-[#60a5fa]" />
                    <span>Everything in Standard</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle size={16} weight="fill" className="shrink-0 text-[#60a5fa]" />
                    <span>Automated email delivery &amp; hosted payment links</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle size={16} weight="fill" className="shrink-0 text-[#60a5fa]" />
                    <span>Daily automated overdue follow-up emails</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle size={16} weight="fill" className="shrink-0 text-[#60a5fa]" />
                    <span>Embedded Pay Now links &amp; Custom Domain</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle size={16} weight="fill" className="shrink-0 text-[#60a5fa]" />
                    <span>External Platform REST API Keys</span>
                  </li>
                </ul>
              </div>
              <Suspense fallback={null}>
                <Show when="signed-out">
                  <SignUpButton
                    mode="modal"
                    forceRedirectUrl="/dashboard/account?plan=PRO"
                  >
                    <button
                      type="button"
                      className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#1a73e8] py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#1557b0]"
                    >
                      Start 7-Day Free Pro Trial
                    </button>
                  </SignUpButton>
                </Show>
                <Show when="signed-in">
                  <Link
                    href="/dashboard/account?plan=PRO"
                    className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#1a73e8] py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#1557b0]"
                  >
                    Upgrade / Manage Pro in Account
                  </Link>
                </Show>
              </Suspense>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section
        id="faq"
        className="border-t border-slate-200 bg-[#fafbfc] py-16"
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0284c7]">
            Questions &amp; Answers
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Everything you need to know before starting.
          </h2>

          <div className="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
            {FAQS.map((item) => (
              <div key={item.q} className="p-5 sm:p-6">
                <h3 className="text-sm font-bold text-slate-900">{item.q}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6">
          <span>
            &copy; 2026 RobQTech Billing &bull; Built by{" "}
            <a
              href="https://robqtech.co.za"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-slate-700 hover:underline"
            >
              RobQTech Solutions
            </a>
          </span>
          <div className="flex items-center gap-4">
            <Link href="/app" className="hover:text-slate-900">
              Invoice &amp; Quote Tool
            </Link>
            <Link href="/dashboard" className="hover:text-slate-900">
              Dashboard
            </Link>
            <a
              href="https://robqtech.co.za/ticket"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-900"
            >
              Help &amp; Support
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
