"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUp, List, X } from "@phosphor-icons/react";

const SECTION_LINKS = [
  { label: "Top", href: "#top" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Invoicing", href: "#invoicing" },
  { label: "Features", href: "#features" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

export function LandingMobileMenu({ isSignedIn }: { isSignedIn?: boolean }) {
  const [open, setOpen] = useState(false);

  function handleJump(href: string) {
    setOpen(false);
    const id = href.replace(/^#/, "");
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={open}
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:bg-slate-50"
      >
        {open ? <X className="h-4 w-4" /> : <List className="h-4 w-4" />}
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 top-16 z-40 bg-slate-950/20 backdrop-blur-[1px]"
            onClick={() => setOpen(false)}
          />
          <div className="fixed inset-x-0 top-16 z-50 border-b border-slate-200 bg-white px-4 py-3 shadow-lg">
            <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Jump to section
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {SECTION_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleJump(item.href);
                  }}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-800 transition hover:border-sky-200 hover:bg-sky-50 hover:text-[#0369a1]"
                >
                  <span>{item.label}</span>
                  {item.href === "#top" && (
                    <ArrowUp className="h-3.5 w-3.5 text-slate-400" />
                  )}
                </a>
              ))}
              <Link
                href="/app"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center rounded-lg bg-[#0284c7] px-3 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#0369a1]"
              >
                Free Tool →
              </Link>
              {isSignedIn && (
                <Link
                  href="/dashboard"
                  onClick={() => setOpen(false)}
                  className="col-span-2 flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Go to Dashboard
                </Link>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

