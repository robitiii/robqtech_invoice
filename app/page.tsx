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
  Check,
  FileCheck2,
  KeyRound,
  Landmark,
  Link2,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { RobQTechLogo } from "@/components/RobQTechLogo";
import { HeroMiniInvoice } from "@/components/HeroMiniInvoice";

const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "RobQTech Solutions",
  alternateName: ["RobQTech", "robqtech.co.za"],
  url: "https://robqtech.co.za/",
};

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Set your business & bank once",
    desc: "Save your company name, VAT number, EFT banking details, and PayShap ID once—it auto-fills every future invoice.",
  },
  {
    step: "02",
    title: "Capture client details in seconds",
    desc: "Paste a WhatsApp or email message to auto-fill line items, or send a 15-second intake link so clients enter their own billing info.",
  },
  {
    step: "03",
    title: "Send A4 PDFs via WhatsApp or Email",
    desc: "Export crisp A4 PDFs, share directly on WhatsApp, or email a hosted invoice link with an embedded Pay Now button.",
  },
  {
    step: "04",
    title: "Track & chase overdue automatically",
    desc: "Monitor Pending, Overdue, and Paid invoices from your Dashboard while daily automated follow-up reminders chase late payments.",
  },
];

const FEATURES = [
  {
    icon: MessageCircle,
    title: "WhatsApp PDF & Smart Paste",
    desc: "Paste a messy WhatsApp message to extract client details and line items, then share the A4 PDF back to WhatsApp in one tap.",
  },
  {
    icon: FileCheck2,
    title: "15% SARS VAT Compliance",
    desc: "Toggle VAT registration on/off. Automatically switches to Tax Invoice, calculates 15% VAT, and flags the R5,000 Full Tax Invoice rule.",
  },
  {
    icon: Link2,
    title: "Client Intake Links",
    desc: "Send a personal link to new clients on WhatsApp. They fill in their company, address, and VAT#—and you get notified immediately.",
  },
  {
    icon: BellRing,
    title: "Automated Overdue Follow-Ups",
    desc: "Daily checks mark past-due invoices Overdue and send polite follow-up emails automatically so you get paid without awkward chasing.",
  },
  {
    icon: Landmark,
    title: "SA EFT & PayShap Built In",
    desc: "Display your bank name, account number, branch code, PayShap ID, and invoice reference cleanly on every A4 PDF.",
  },
  {
    icon: KeyRound,
    title: "External Platform REST API",
    desc: "Pro accounts can generate API keys to pull live pending, overdue, and paid invoice data into another RobQTech CRM or portal.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#fafbfc] text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_JSON_LD) }}
      />

      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="shrink-0">
            <RobQTechLogo showSubtext={false} />
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-semibold text-slate-600 md:flex">
            <a href="#features" className="hover:text-slate-900">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-slate-900">
              How It Works
            </a>
            <a href="#pricing" className="hover:text-slate-900">
              Pricing
            </a>
            <Link href="/app" className="text-[#0369a1] hover:underline">
              Free Invoice Tool
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Suspense fallback={null}>
              <Show when="signed-out">
                <SignInButton mode="modal" forceRedirectUrl="/app">
                  <button
                    type="button"
                    className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Log in
                  </button>
                </SignInButton>
                <SignUpButton mode="modal" forceRedirectUrl="/app">
                  <button
                    type="button"
                    className="rounded-lg bg-[#0284c7] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#0369a1]"
                  >
                    Start free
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
      </header>

      {/* Split Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 lg:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0284c7]">
              Invoice &amp; Collections Software for South African Businesses
            </p>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:leading-[1.08]">
              Invoicing software that gets South African businesses paid.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
              Invoices your clients actually open. RobQTech Billing sends A4
              PDFs on WhatsApp or email, captures client details with a link,
              and chases overdue invoices automatically. Free plan includes 5
              cloud invoices. Standard is R29.99/mo, Pro is R89.99/mo with a
              7-day free trial.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Suspense fallback={null}>
                <Show when="signed-out">
                  <SignUpButton mode="modal" forceRedirectUrl="/app">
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
                    <span>Open Invoice Workspace</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Show>
              </Suspense>

              <Link
                href="/app"
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                Make an invoice, no account
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroMiniInvoice />
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-t border-slate-200 bg-white py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0284c7]">
            How It Works
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            From WhatsApp message to paid invoice in 4 steps.
          </h2>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => (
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

      {/* Features */}
      <section id="features" className="border-t border-slate-200 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#065f46]">
            Built for South Africa
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Less typing. Faster collections.
          </h2>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-[#0284c7]">
                    <Icon className="h-4 w-4" />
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
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Start free. Upgrade only when it pays for itself.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {/* Free */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
              <div>
                <h3 className="text-base font-bold text-slate-900">Free</h3>
                <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">
                  R0
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  For solo freelancers getting started
                </p>
                <ul className="mt-5 space-y-2.5 text-xs text-slate-600">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-slate-400" />
                    <span>Unlimited A4 PDF &amp; WhatsApp exports</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-slate-400" />
                    <span>15% SARS VAT &amp; EFT/PayShap block</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-slate-400" />
                    <span>Business Profile cloud sync</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-slate-400" />
                    <span>Up to 5 cloud-saved invoices</span>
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
                <h3 className="text-base font-bold text-slate-900">Standard</h3>
                <p className="mt-2 font-mono text-3xl font-extrabold text-[#0369a1]">
                  R29.99
                  <span className="text-xs font-medium text-slate-500">/mo</span>
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  White-label PDFs &amp; client directory
                </p>
                <ul className="mt-5 space-y-2.5 text-xs font-medium text-slate-800">
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#0284c7]" />
                    <span>Unlimited cloud-saved invoices</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#0284c7]" />
                    <span>Client Directory &amp; Intake Links</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#0284c7]" />
                    <span>Remove RobQTech branding footer</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/app"
                className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#0284c7] py-2.5 text-xs font-bold text-white hover:bg-[#0369a1]"
              >
                Choose Standard — R29.99/mo
              </Link>
            </div>

            {/* Pro */}
            <div className="relative flex flex-col justify-between rounded-2xl border-2 border-[#065f46] bg-emerald-50/25 p-6">
              <span className="absolute -top-3 right-5 rounded-full bg-[#065f46] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                7-Day Free Trial
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-900">Pro</h3>
                <p className="mt-2 font-mono text-3xl font-extrabold text-[#065f46]">
                  R89.99
                  <span className="text-xs font-medium text-slate-500">/mo</span>
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Full automation &amp; receivables tracking
                </p>
                <ul className="mt-5 space-y-2.5 text-xs font-medium text-slate-800">
                  <li className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#065f46]" />
                    <span>Everything in Standard</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#065f46]" />
                    <span>Automated email delivery &amp; /i/[id] links</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#065f46]" />
                    <span>Daily automated overdue follow-up emails</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#065f46]" />
                    <span>Embedded Pay Now links &amp; Custom Domain</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#065f46]" />
                    <span>External Platform REST API Keys</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/app"
                className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#065f46] py-2.5 text-xs font-bold text-white hover:bg-[#047857]"
              >
                Start 7-Day Free Pro Trial
              </Link>
            </div>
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
              Invoice Tool
            </Link>
            <Link href="/dashboard" className="hover:text-slate-900">
              Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
