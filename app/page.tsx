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
  CaretDown,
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
import { LandingMobileMenu } from "@/components/LandingMobileMenu";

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

const JOURNEY_STEPS = [
  {
    step: "01",
    title: "Let your client fill their details",
    desc: "Send your personal link on WhatsApp. Your client types their own company name, address, and VAT number once—no back-and-forth typing.",
  },
  {
    step: "02",
    title: "Send an A4 quote in 15s",
    desc: "Add labour, materials, and 15% VAT on your phone, then share the clean A4 quote straight to WhatsApp or email.",
  },
  {
    step: "03",
    title: "Turn quote into invoice in 1 click",
    desc: "When the client approves your quote, turn it into a Tax Invoice in one tap—with your EFT & PayShap details ready.",
  },
  {
    step: "04",
    title: "See who paid & chase late EFTs",
    desc: "Check what is Paid, Pending, or Overdue in one place while automatic reminders follow up on unpaid invoices.",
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
    desc: "Quote inverters, panels, DB boards, CoCs, and labour in 15 seconds. Turn accepted quotes into invoices in one tap.",
  },
  {
    icon: HardHat,
    title: "Plumbers, Builders & Contractors",
    desc: "Send quotes from site on your phone. Let clients enter their own address via your link while you focus on the job.",
  },
  {
    icon: Briefcase,
    title: "Freelancers & Small Businesses",
    desc: "Send clean white-label Tax Invoices, see who has paid, and let automatic reminders chase overdue EFTs.",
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
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <div id="top" className="min-h-screen overflow-x-clip bg-[#fafbfc] text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_JSON_LD) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(SOFTWARE_JSON_LD) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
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
            <LandingMobileMenu />
          </div>
        </div>

        {/* Mobile Quick Navigation Strip */}
        <nav className="flex items-center gap-4 overflow-x-auto border-t border-slate-100 px-4 py-2 text-xs font-semibold text-slate-600 md:hidden">
          <a href="#how-it-works" className="shrink-0 hover:text-slate-950">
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
              Quotes &amp; Invoices on Your Phone
            </p>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:leading-[1.06]">
              Send quotes &amp; invoices on WhatsApp in 15 seconds.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
              Built for South African electricians, plumbers, solar installers,
              contractors, and freelancers. Create clean A4 quotes and invoices
              from your phone, share on WhatsApp, and track who has paid.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/app"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0284c7] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0369a1]"
              >
                <span>Create Your First Invoice Free</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Suspense fallback={null}>
                <Show when="signed-out">
                  <SignUpButton
                    mode="modal"
                    forceRedirectUrl="/dashboard/account?plan=PRO"
                  >
                    <button
                      type="button"
                      className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
                    >
                      Start 7-Day Pro Trial
                    </button>
                  </SignUpButton>
                </Show>
                <Show when="signed-in">
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
                  >
                    Open Dashboard
                  </Link>
                </Show>
              </Suspense>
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

      {/* 3-Point Trust Strip (right below Hero) */}
      <section className="border-y border-slate-800 bg-slate-950 py-5 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-8 gap-y-3 px-4 text-xs font-semibold text-slate-200 sm:justify-between sm:px-6 sm:text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle size={16} weight="fill" className="text-[#38bdf8]" />
            <span>Works on any phone — no app download</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle size={16} weight="fill" className="text-[#34d399]" />
            <span>15% SARS VAT &amp; EFT / PayShap built in</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle size={16} weight="fill" className="text-[#60a5fa]" />
            <span>Free to start — no card required</span>
          </div>
        </div>
      </section>

      {/* 4-Step Customer Journey */}
      <section
        id="how-it-works"
        className="scroll-mt-28 md:scroll-mt-20 border-t border-slate-200 bg-white py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0284c7]">
            How It Works
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            4 simple steps from client enquiry to paid EFT.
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

      {/* Dedicated Quotations Showcase (desktop) */}
      <section
        id="quotations"
        className="hidden md:block scroll-mt-20 border-t border-slate-200 bg-[#fafbfc] py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0284c7]">
              Quotations &amp; Estimates
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              Send a quote on site. Turn it into an invoice in 1 click.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Pick your trade below to see how South African electricians, solar
              installers, plumbers, contractors, and freelancers send quotes
              and flip approved jobs straight into invoices.
            </p>
          </div>

          <QuotationsShowcase />
        </div>
      </section>

      {/* Invoicing, Collections & Financial Reports Showcase */}
      <section
        id="invoicing"
        className="scroll-mt-28 md:scroll-mt-20 border-t border-slate-200 bg-white py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#065f46]">
                Payment Tracking
              </p>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                See who paid and who still owes you.
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Every quote and invoice is saved in your Dashboard. See what is
                Paid, Pending, or Overdue at a glance—and let automatic emails
                follow up on late payments.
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
        className="scroll-mt-28 md:scroll-mt-20 border-t border-slate-200 bg-[#fafbfc] py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-14">
          {/* Industries */}
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0284c7]">
              Who It&apos;s For
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              Built for busy South African businesses.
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
        className="scroll-mt-28 md:scroll-mt-20 border-t border-slate-200 bg-white py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="max-w-xl">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0284c7]">
                Simple ZAR Pricing
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                Start free. Upgrade only when it pays for itself.
              </h2>
            </div>
            <span className="text-xs font-semibold text-[#0284c7] md:hidden">
              Swipe plans &rarr;
            </span>
          </div>

          <div className="mt-6 flex gap-4 overflow-x-auto snap-x snap-mandatory pt-4 pb-3 -mx-4 px-4 md:mt-10 md:mx-0 md:px-0 md:pt-0 md:pb-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible">
            {/* Free */}
            <div className="w-[84%] sm:w-[70%] shrink-0 snap-center md:w-auto flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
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
            <div className="w-[84%] sm:w-[70%] shrink-0 snap-center md:w-auto flex flex-col justify-between rounded-2xl border-2 border-[#0284c7] bg-sky-50/25 p-6">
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
            <div className="w-[84%] sm:w-[70%] shrink-0 snap-center md:w-auto relative flex flex-col justify-between rounded-2xl border-2 border-[#1a73e8] bg-[#0b1120] p-6 text-white shadow-[0_20px_50px_-15px_rgba(26,115,232,0.28)]">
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
        className="scroll-mt-28 md:scroll-mt-20 border-t border-slate-200 bg-[#fafbfc] py-16"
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
              <details key={item.q} className="group p-5 sm:p-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-slate-900 [&::-webkit-details-marker]:hidden">
                  <span>{item.q}</span>
                  <CaretDown
                    size={16}
                    weight="bold"
                    className="shrink-0 text-slate-400 transition-transform duration-200 group-open:rotate-180"
                  />
                </summary>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                  {item.a}
                </p>
              </details>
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
