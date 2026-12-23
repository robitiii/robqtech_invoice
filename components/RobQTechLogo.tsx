"use client";

import React from "react";

interface RobQTechLogoProps {
  className?: string;
  showSubtext?: boolean;
  compactMobile?: boolean;
}

/**
 * RobQTech Billing brand mark using the official RobQTech logo.
 * Set compactMobile to show only the square emblem on narrow screens (< sm).
 */
export function RobQTechLogo({
  className = "",
  showSubtext = true,
  compactMobile = false,
}: RobQTechLogoProps) {
  return (
    <div className={`flex shrink-0 items-center gap-2.5 ${className}`}>
      <div
        className={`flex shrink-0 items-center justify-center overflow-hidden bg-white p-0.5 ring-1 ring-slate-200 ${
          compactMobile
            ? "h-9 w-9 rounded-lg sm:h-9 sm:w-9"
            : "h-10 w-10 rounded-xl shadow-xs"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/robqtech-logo.jpg"
          alt="RobQTech Solutions"
          className="h-full w-full object-contain"
        />
      </div>
      <div
        className={
          compactMobile
            ? "hidden flex-col leading-none sm:flex"
            : "flex flex-col leading-none"
        }
      >
        <div className="flex items-center gap-1.5">
          <span className="text-base font-bold tracking-tight text-slate-900">
            RobQTech
          </span>
          <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#0369a1] ring-1 ring-sky-600/20">
            Billing
          </span>
        </div>
        {showSubtext && (
          <span className="mt-0.5 hidden text-[11px] font-medium text-slate-500 sm:block">
            by RobQTech Solutions
          </span>
        )}
      </div>
    </div>
  );
}
