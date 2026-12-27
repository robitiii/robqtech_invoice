import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { RobQTechLogo } from "@/components/RobQTechLogo";

export type LegalPageKey = "terms" | "privacy" | "refunds" | "cookies";

const LEGAL_NAV: { key: LegalPageKey; href: string; label: string }[] = [
  { key: "terms", href: "/terms", label: "Terms of Service" },
  { key: "privacy", href: "/privacy", label: "Privacy & POPIA" },
  { key: "refunds", href: "/refunds", label: "Billing & Refunds" },
  { key: "cookies", href: "/cookies", label: "Cookies" },
];

interface LegalPageShellProps {
  active: LegalPageKey;
  eyebrow: string;
  title: string;
  subtitle: string;
  effectiveDate?: string;
  summary?: string[];
  children: React.ReactNode;
}

export function LegalPageShell({
  active,
  eyebrow,
  title,
  subtitle,
  effectiveDate = "27 December 2026",
  summary,
  children,
}: LegalPageShellProps) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Minimal Header */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="shrink-0" aria-label="RobQTech Billing home">
              <RobQTechLogo />
            </Link>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold sm:gap-3">
            <Link
              href="/"
              className="hidden items-center gap-1 rounded-md px-2.5 py-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 sm:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Home</span>
            </Link>
            <Link
              href="/app"
              className="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950"
            >
              Open Tool
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex h-8 items-center rounded-md bg-slate-950 px-3 text-white transition-colors hover:bg-slate-800"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Horizontal Policy Switcher */}
        <nav
          aria-label="Legal policies"
          className="no-print mb-8 flex flex-wrap gap-2"
        >
          {LEGAL_NAV.map((item) => {
            const isActive = item.key === active;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex items-center rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? "border-slate-950 bg-slate-950 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-950"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Document Header */}
        <article className="rounded-xl border border-slate-200 bg-white px-6 py-8 sm:px-10 sm:py-12">
          <header className="border-b border-slate-200 pb-7">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1a73e8]">
              {eyebrow}
            </p>
            <h1 className="font-display mt-2.5 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              {title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
              {subtitle}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span>
                Effective &amp; Last Updated:{" "}
                <strong className="font-semibold text-slate-800">
                  {effectiveDate}
                </strong>
              </span>
              <span aria-hidden="true">&middot;</span>
              <span>Jurisdiction: Republic of South Africa</span>
            </div>
          </header>

          {/* Optional At-a-Glance Summary */}
          {summary && summary.length > 0 && (
            <div className="mt-7 rounded-lg border border-slate-200 bg-slate-50 p-5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-700">
                Key Points
              </p>
              <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-slate-700">
                {summary.map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <span
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1a73e8]"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Policy Body */}
          <div className="mt-8 space-y-8 text-[14px] leading-relaxed text-slate-700 [&_a]:font-medium [&_a]:text-[#1a73e8] [&_a]:underline [&_a]:decoration-slate-300 [&_a]:underline-offset-2 hover:[&_a]:text-[#1557b0] [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:text-slate-950 [&_h3]:mt-4 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-slate-900 [&_section]:space-y-3 [&_section]:border-t [&_section]:border-slate-100 [&_section]:pt-7 first:[&_section]:border-t-0 first:[&_section]:pt-0 [&_strong]:font-semibold [&_strong]:text-slate-900 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
            {children}
          </div>
        </article>
      </main>

      {/* Footer */}
      <footer className="no-print border-t border-slate-200 bg-white py-10">
        <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="space-y-1">
            <p className="font-semibold text-slate-900">
              RobQTech Billing &middot; Operated by{" "}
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
              Legal &amp; Support:{" "}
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
