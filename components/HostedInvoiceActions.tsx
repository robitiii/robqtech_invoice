"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  Loader2,
  Printer,
  Send,
} from "lucide-react";
import { DocumentType } from "@/types/invoice";

const SignaturePad = dynamic(
  () => import("@/components/ui/SignaturePad").then((m) => m.SignaturePad),
  { ssr: false }
);

interface AcceptanceAudit {
  signerName: string;
  createdAt: string;
  snapshotHash: string;
  signatureDataUrl: string | null;
}

interface HostedInvoiceActionsProps {
  invoiceId: string;
  documentType: DocumentType;
  payNowUrl?: string | null;
  externalProposalUrl?: string | null;
  externalProposalLabel?: string | null;
  isPaid: boolean;
  balanceLabel: string;
  totalLabel: string;
  canApproveQuote: boolean;
  initialApprovedAt?: string | null;
  initialConvertedInvoiceId?: string | null;
  initialAcceptance?: AcceptanceAudit | null;
}

export function HostedInvoiceActions({
  invoiceId,
  documentType,
  payNowUrl,
  externalProposalUrl,
  externalProposalLabel,
  isPaid,
  balanceLabel,
  totalLabel,
  canApproveQuote,
  initialApprovedAt = null,
  initialConvertedInvoiceId = null,
  initialAcceptance = null,
}: HostedInvoiceActionsProps) {
  const router = useRouter();
  const isQuote = documentType === "QUOTE";
  const isCreditNote = documentType === "CREDIT_NOTE";

  const [approvedAt, setApprovedAt] = useState<string | null>(initialApprovedAt);
  const [convertedInvoiceId, setConvertedInvoiceId] = useState<string | null>(
    initialConvertedInvoiceId
  );
  const [acceptance, setAcceptance] = useState<AcceptanceAudit | null>(
    initialAcceptance
  );

  const [panel, setPanel] = useState<"none" | "approve" | "revision" | "report">(
    "none"
  );
  const [approverName, setApproverName] = useState("");
  const [approverEmail, setApproverEmail] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [revisionNote, setRevisionNote] = useState("");
  const [revisionSent, setRevisionSent] = useState(false);

  const [payMethod, setPayMethod] = useState<"eft" | "payshap">("eft");
  const [payRef, setPayRef] = useState("");
  const [payNote, setPayNote] = useState("");
  const [payReported, setPayReported] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleApproveQuote(e: React.FormEvent) {
    e.preventDefault();
    if (!approverName.trim()) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg("Please tick the terms acceptance checkbox.");
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/quotes/${invoiceId}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "approve",
          approverName: approverName.trim(),
          approverEmail: approverEmail.trim(),
          acceptedTerms: true,
          signatureDataUrl,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        approvedAt?: string;
        approvedBy?: string;
        snapshotHash?: string;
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
      const ts = data.approvedAt ?? new Date().toISOString();
      setApprovedAt(ts);
      setConvertedInvoiceId(data.invoiceId ?? null);
      setAcceptance({
        signerName: data.approvedBy ?? approverName.trim(),
        createdAt: ts,
        snapshotHash: data.snapshotHash ?? "",
        signatureDataUrl,
      });
      setPanel("none");
      if (data.invoiceUrl) {
        router.push(data.invoiceUrl);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleRequestRevision(e: React.FormEvent) {
    e.preventDefault();
    if (!revisionNote.trim()) {
      setErrorMsg("Please describe what needs to be changed.");
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/quotes/${invoiceId}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "request_revision",
          approverName: approverName.trim(),
          approverEmail: approverEmail.trim(),
          revisionNote: revisionNote.trim(),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error ?? "Could not send revision request.");
        return;
      }
      setRevisionSent(true);
      setPanel("none");
    } finally {
      setBusy(false);
    }
  }

  async function handleReportPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payRef.trim()) {
      setErrorMsg("Please enter your EFT or PayShap payment reference.");
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/payments/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method: payMethod,
          reference: payRef.trim(),
          note: payNote.trim(),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error ?? "Could not submit payment reference.");
        return;
      }
      setPayReported(true);
      setPanel("none");
    } finally {
      setBusy(false);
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
              : isCreditNote
                ? "Credit Note"
                : isPaid
                  ? "Invoice Paid"
                  : "Payment Pending"}
          </p>
          <p className="font-mono text-base font-extrabold tabular-nums text-slate-900">
            {isQuote
              ? `Quoted: ${totalLabel}`
              : isCreditNote
                ? `Credit: ${totalLabel}`
                : isPaid
                  ? "Paid in full"
                  : `${balanceLabel} due`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {externalProposalUrl && (
            <a
              href={externalProposalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{externalProposalLabel || "View Proposal"}</span>
            </a>
          )}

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
            <>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setPanel(panel === "revision" ? "none" : "revision");
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <span>Request Revision</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setPanel(panel === "approve" ? "none" : "approve");
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#065f46] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#047857]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Approve Quote</span>
              </button>
            </>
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

          {!isQuote && !isCreditNote && !isPaid && (
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setPanel(panel === "report" ? "none" : "report");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Report EFT / PayShap</span>
            </button>
          )}

          {!isQuote && !isCreditNote && !isPaid && payNowUrl && (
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

      {/* Auditable Quote Acceptance Form */}
      {isQuote && panel === "approve" && !approvedAt && (
        <form
          onSubmit={handleApproveQuote}
          className="mx-auto mt-3 max-w-4xl space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs"
        >
          <p className="font-semibold text-[#065f46]">
            Sign &amp; Approve Quotation
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Full name (required)"
              value={approverName}
              onChange={(e) => setApproverName(e.target.value)}
              className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#065f46] focus:outline-none"
            />
            <input
              type="email"
              placeholder="Email address (optional)"
              value={approverEmail}
              onChange={(e) => setApproverEmail(e.target.value)}
              className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#065f46] focus:outline-none"
            />
          </div>

          <SignaturePad onChange={setSignatureDataUrl} />

          <label className="flex items-start gap-2 text-[11px] text-slate-700">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 rounded border-slate-300"
            />
            <span>
              I accept the scope, pricing, and terms stated in this quotation.
              A timestamped SHA-256 audit record (including name, optional
              email, signature, and IP address) will be stored in accordance
              with our{" "}
              <Link
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#065f46] underline underline-offset-2"
              >
                Privacy Policy
              </Link>
              .
            </span>
          </label>

          {errorMsg && (
            <p className="text-[11px] font-semibold text-rose-600">{errorMsg}</p>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => setPanel("none")}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#065f46] px-4 py-1.5 font-bold text-white hover:bg-[#047857] disabled:opacity-60"
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{busy ? "Approving..." : "Confirm & Approve"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Request Revision Form */}
      {isQuote && panel === "revision" && !approvedAt && (
        <form
          onSubmit={handleRequestRevision}
          className="mx-auto mt-3 max-w-4xl space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs"
        >
          <p className="font-semibold text-slate-900">Request a Revision</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Your name"
              value={approverName}
              onChange={(e) => setApproverName(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
            />
            <input
              type="email"
              placeholder="Your email"
              value={approverEmail}
              onChange={(e) => setApproverEmail(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
            />
          </div>
          <textarea
            rows={2}
            required
            placeholder="Describe the changes you need..."
            value={revisionNote}
            onChange={(e) => setRevisionNote(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
          />
          {errorMsg && (
            <p className="text-[11px] font-semibold text-rose-600">{errorMsg}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPanel("none")}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-slate-900 px-4 py-1.5 font-semibold text-white"
            >
              {busy ? "Sending..." : "Send Request"}
            </button>
          </div>
        </form>
      )}

      {/* Report Manual EFT / PayShap Payment */}
      {!isQuote && !isCreditNote && panel === "report" && !isPaid && (
        <form
          onSubmit={handleReportPayment}
          className="mx-auto mt-3 max-w-4xl space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs"
        >
          <p className="font-semibold text-slate-900">
            Report EFT or PayShap Payment
          </p>
          <p className="text-[11px] leading-relaxed text-slate-500">
            The supplier will be notified by email to verify your payment.
            Standard SA EFT can take 1&ndash;3 business days to reflect; PayShap
            usually clears immediately.
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            <select
              value={payMethod}
              onChange={(e) =>
                setPayMethod(e.target.value as "eft" | "payshap")
              }
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
            >
              <option value="eft">SA EFT</option>
              <option value="payshap">PayShap</option>
            </select>
            <input
              type="text"
              required
              placeholder="Payment / proof reference"
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
            />
            <input
              type="text"
              placeholder="Note (optional)"
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
            />
          </div>
          {errorMsg && (
            <p className="text-[11px] font-semibold text-rose-600">{errorMsg}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPanel("none")}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-slate-900 px-4 py-1.5 font-semibold text-white"
            >
              {busy ? "Submitting..." : "Submit for Verification"}
            </button>
          </div>
        </form>
      )}

      {revisionSent && (
        <div className="mx-auto mt-3 max-w-4xl rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700">
          Your revision request has been sent to the sender.
        </div>
      )}

      {payReported && (
        <div className="mx-auto mt-3 max-w-4xl rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-800">
          Payment reference submitted and the supplier has been notified. The
          invoice will update to Paid once funds are verified.
        </div>
      )}

      {/* Verified Quote Acceptance Audit Receipt */}
      {isQuote && approvedAt && (
        <div className="mx-auto mt-3 flex max-w-4xl flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs text-[#065f46]">
          <div className="space-y-0.5">
            <p className="font-semibold">
              Approved
              {acceptance?.signerName ? ` by ${acceptance.signerName}` : ""}
              {acceptance?.createdAt
                ? ` on ${new Date(acceptance.createdAt).toLocaleString("en-ZA")}`
                : ""}
            </p>
            {acceptance?.snapshotHash && (
              <p className="font-mono text-[10px] text-emerald-800/80">
                SHA-256: {acceptance.snapshotHash.slice(0, 24)}...
              </p>
            )}
          </div>
          {acceptance?.signatureDataUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={acceptance.signatureDataUrl}
              alt="Client signature"
              className="h-9 max-w-[140px] rounded border border-emerald-200 bg-white object-contain px-1"
            />
          )}
        </div>
      )}
    </div>
  );
}
