"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Download,
  Loader2,
  Printer,
} from "lucide-react";
import { DocumentType } from "@/types/invoice";

interface HostedInvoiceActionsProps {
  invoiceId: string;
  documentType: DocumentType;
  payNowUrl?: string | null;
  isPaid: boolean;
  balanceLabel: string;
  totalLabel: string;
  canApproveQuote: boolean;
  initialApprovedAt?: string | null;
  initialConvertedInvoiceId?: string | null;
}

export function HostedInvoiceActions({
  invoiceId,
  documentType,
  payNowUrl,
  isPaid,
  balanceLabel,
  totalLabel,
  canApproveQuote,
  initialApprovedAt = null,
  initialConvertedInvoiceId = null,
}: HostedInvoiceActionsProps) {
  const router = useRouter();
  const isQuote = documentType === "QUOTE";
  const [approvedAt, setApprovedAt] = useState<string | null>(initialApprovedAt);
  const [convertedInvoiceId, setConvertedInvoiceId] = useState<string | null>(
    initialConvertedInvoiceId
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [approverName, setApproverName] = useState("");
  const [approving, setApproving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleApproveQuote(e: React.FormEvent) {
    e.preventDefault();
    setApproving(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/quotes/${invoiceId}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approverName }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        approvedAt?: string;
        invoiceId?: string | null;
        invoiceUrl?: string | null;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setErrorMsg(
          data.error ?? "Unable to approve quotation right now. Please try again."
        );
        return;
      }
      setApprovedAt(data.approvedAt ?? new Date().toISOString());
      setConvertedInvoiceId(data.invoiceId ?? null);
      setConfirmOpen(false);
      if (data.invoiceUrl) {
        router.push(data.invoiceUrl);
      }
    } finally {
      setApproving(false);
    }
  }

  return (
    <div className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {isQuote
              ? approvedAt
                ? "Quotation Approved"
                : "Quotation"
              : isPaid
              ? "Invoice Paid"
              : "Payment Pending"}
          </p>
          <p className="font-mono text-base font-extrabold text-slate-900">
            {isQuote
              ? `Quoted: ${totalLabel}`
              : isPaid
              ? "Paid in full"
              : `${balanceLabel} due`}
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

          {isQuote && canApproveQuote && !approvedAt && (
            <button
              type="button"
              onClick={() => setConfirmOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#065f46] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#047857]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Approve Quote</span>
            </button>
          )}

          {isQuote && approvedAt && convertedInvoiceId && (
            <Link
              href={`/i/${convertedInvoiceId}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a73e8] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#1557b0]"
            >
              <span>View &amp; Pay Invoice</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}

          {!isQuote && !isPaid && payNowUrl && (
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

      {/* Inline Approval Confirmation Bar */}
      {isQuote && confirmOpen && !approvedAt && (
        <form
          onSubmit={handleApproveQuote}
          className="mx-auto mt-3 flex max-w-4xl flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs"
        >
          <div className="flex flex-1 flex-wrap items-center gap-2 min-w-[220px]">
            <span className="font-semibold text-[#065f46]">
              Confirm quotation approval:
            </span>
            <input
              type="text"
              placeholder="Your full name (optional)"
              value={approverName}
              onChange={(e) => setApproverName(e.target.value)}
              className="flex-1 min-w-[180px] rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#065f46] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={approving}
              onClick={() => setConfirmOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={approving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#065f46] px-4 py-1.5 font-bold text-white hover:bg-[#047857] disabled:opacity-60"
            >
              {approving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{approving ? "Approving..." : "Confirm & Approve"}</span>
            </button>
          </div>
          {errorMsg && (
            <p className="w-full text-[11px] font-semibold text-rose-600">
              {errorMsg}
            </p>
          )}
        </form>
      )}

      {isQuote && approvedAt && !convertedInvoiceId && (
        <div className="mx-auto mt-3 max-w-4xl rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2 text-xs font-semibold text-[#065f46]">
          Thank you! Your quote approval has been sent to the business owner.
        </div>
      )}
    </div>
  );
}
