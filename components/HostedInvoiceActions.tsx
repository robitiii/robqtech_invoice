"use client";

import React from "react";
import { CreditCard, Download, Printer } from "lucide-react";

interface HostedInvoiceActionsProps {
  payNowUrl?: string | null;
  isPaid: boolean;
  balanceLabel: string;
}

export function HostedInvoiceActions({
  payNowUrl,
  isPaid,
  balanceLabel,
}: HostedInvoiceActionsProps) {
  return (
    <div className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {isPaid ? "Invoice Paid" : "Payment Pending"}
          </p>
          <p className="font-mono text-base font-extrabold text-slate-900">
            {isPaid ? "Paid in full" : `${balanceLabel} due`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download PDF</span>
          </button>

          {!isPaid && payNowUrl && (
            <a
              href={payNowUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0284c7] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#0369a1]"
            >
              <CreditCard className="h-3.5 w-3.5" />
              <span>Pay Now</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
