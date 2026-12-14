"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";

interface NavItem {
  label: string;
  href: string;
  id: string;
}

const DESKTOP_ITEMS: NavItem[] = [
  { label: "Quotations", href: "#quotations", id: "quotations" },
  { label: "Invoicing", href: "#invoicing", id: "invoicing" },
  { label: "Features", href: "#features", id: "features" },
  { label: "Pricing", href: "#pricing", id: "pricing" },
  { label: "FAQ", href: "#faq", id: "faq" },
];

const MOBILE_ITEMS: NavItem[] = [
  { label: "Quotations", href: "#how-it-works", id: "how-it-works" },
  { label: "Invoicing", href: "#invoicing", id: "invoicing" },
  { label: "Features", href: "#features", id: "features" },
  { label: "Pricing", href: "#pricing", id: "pricing" },
  { label: "FAQ", href: "#faq", id: "faq" },
];

function useSectionNavigation(items: NavItem[]) {
  const [activeId, setActiveId] = useState<string>("");
  const lockUntilRef = useRef<number>(0);

  useEffect(() => {
    const ids = items.map((item) => item.id);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < lockUntilRef.current) return;
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-20% 0px -55% 0px",
        threshold: [0.1, 0.35, 0.6],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [items]);

  function handleNavClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    id: string
  ) {
    e.preventDefault();
    setActiveId(id);
    lockUntilRef.current = Date.now() + 850;

    const target = document.getElementById(id);
    if (!target) return;

    target.scrollIntoView({ behavior: "smooth", block: "start" });
    target.classList.remove("nav-section-arrive");
    // Force reflow so rapid clicks replay the arrival animation cleanly
    void target.offsetWidth;
    target.classList.add("nav-section-arrive");
    window.setTimeout(() => {
      target.classList.remove("nav-section-arrive");
    }, 950);
  }

  return { activeId, handleNavClick };
}

export function DesktopNavLinks() {
  const { activeId, handleNavClick } = useSectionNavigation(DESKTOP_ITEMS);

  return (
    <nav className="hidden items-center gap-5 text-xs font-semibold text-slate-600 md:flex">
      {DESKTOP_ITEMS.map((item) => {
        const isActive = activeId === item.id;
        return (
          <a
            key={item.id}
            href={item.href}
            onClick={(e) => handleNavClick(e, item.id)}
            className={`relative py-1 transition-all duration-200 active:scale-95 ${
              isActive
                ? "text-[#0369a1]"
                : "text-slate-600 hover:text-slate-950"
            }`}
          >
            <span>{item.label}</span>
            <span
              aria-hidden="true"
              className={`absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#0284c7] transition-transform duration-300 ease-out origin-left ${
                isActive ? "scale-x-100" : "scale-x-0"
              }`}
            />
          </a>
        );
      })}
      <Link
        href="/app"
        className="text-[#0369a1] transition-transform duration-150 hover:underline active:scale-95"
      >
        Free Tool
      </Link>
    </nav>
  );
}

export function MobileStickyNavStrip() {
  const { activeId, handleNavClick } = useSectionNavigation(MOBILE_ITEMS);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  useEffect(() => {
    if (!activeId) return;
    const el = linkRefs.current[activeId];
    if (el) {
      el.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [activeId]);

  return (
    <nav className="sticky top-0 z-30 flex items-center gap-2 overflow-x-auto border-b border-slate-200/80 bg-white/95 px-3 py-2 text-xs font-semibold text-slate-600 backdrop-blur md:hidden">
      {MOBILE_ITEMS.map((item) => {
        const isActive = activeId === item.id;
        return (
          <a
            key={item.id}
            ref={(el) => {
              linkRefs.current[item.id] = el;
            }}
            href={item.href}
            onClick={(e) => handleNavClick(e, item.id)}
            className={`shrink-0 rounded-full px-2.5 py-1 transition-all duration-300 ease-out active:scale-95 ${
              isActive
                ? "bg-sky-50 text-[#0369a1] ring-1 ring-sky-200 shadow-2xs"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
            }`}
          >
            {item.label}
          </a>
        );
      })}
      <Link
        href="/app"
        className="shrink-0 rounded-full bg-sky-50/70 px-2.5 py-1 text-[#0369a1] transition-transform duration-150 active:scale-95"
      >
        Free Tool
      </Link>
    </nav>
  );
}
