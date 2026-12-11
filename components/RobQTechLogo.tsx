"use client";

import React from "react";

interface RobQTechLogoProps {
  className?: string;
  showSubtext?: boolean;
}

/**
 * RobQTech Billing brand mark using the official RobQTech logo.
 */
export function RobQTechLogo({
  className = "",
  showSubtext = true,
}: RobQTechLogoProps) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-0.5 shadow-sm ring-1 ring-slate-200">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/robqtech-logo.jpg"
          alt="RobQTech Solutions"
          className="h-full w-full object-contain"
        />
      </div>
      <div className="flex flex-col leading-none">
        <div className="flex items-center gap-1.5">
          <span className="text-base font-bold tracking-tight text-slate-900">
            RobQTech
          </span>
          <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#0369a1] ring-1 ring-sky-600/20">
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
