"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { formatMoneyCents } from "@/components/invoice-templates/types";
import { StatusPill } from "@/components/ui/DataTable";
import {
  CurrencyCode,
  InvoicePaymentRecord,
  PaymentMethod,
} from "@/types/invoice";

interface PaymentsLedgerModalProps {
  invoiceId: string;
  documentNumber: string;
  currency: CurrencyCode;
  onClose: () => void;
  onChanged: () => void;
}

interface LedgerResponse {
  status: string;
  summary: {
    totalCents: number;
    clearedCents: number;
    pendingCents: number;
    balanceCents: number;
  };
  payments: InvoicePaymentRecord[];
}

export function PaymentsLedgerModal({
  invoiceId,
  documentNumber,
  currency,
  onClose,
  onChanged,
}: PaymentsLedgerModalProps) {
  const [data, setData] = useState<LedgerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [amountRand, setAmountRand] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("eft");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [markCleared, setMarkCleared] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/payments`);
      if (!res.ok) throw new Error("Failed to load payment ledger.");
      const json = (await res.json()) as LedgerResponse;
      setData(json);
      if (json.summary.balanceCents > 0) {
        setAmountRand((json.summary.balanceCents / 100).toFixed(2));
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load payments."
      );
    } finally {
      setLoading(false);
    }
  }, [invoiceId]);

  useEffect(() => {
    let active = true;
    fetch(`/api/invoices/${invoiceId}/payments`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load payment ledger.");
        return (await res.json()) as LedgerResponse;
      })
      .then((json) => {
        if (!active) return;
        setData(json);
        if (json.summary.balanceCents > 0) {
          setAmountRand((json.summary.balanceCents / 100).toFixed(2));
        }
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load payments."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [invoiceId]);

  async function handleAddPayment(e: React.FormEvent) {
    e.preventDefault();
    const parsed = Number.parseFloat(amountRand);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setErrorMsg("Enter a valid positive amount.");
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountCents: Math.round(parsed * 100),
          method,
          reference,
          note,
          markCleared,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(json.error ?? "Could not record payment.");
        return;
      }
      setReference("");
      setNote("");
      await load();
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  async function handleReview(
    paymentId: string,
    action: "cleared" | "rejected"
  ) {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/payments`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId, action }),
      });
      if (!res.ok) {
        setErrorMsg("Could not update payment status.");
        return;
      }
      await load();
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Payment Ledger
            </h2>
            <p className="font-mono text-xs text-slate-500">{documentNumber}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment ledger"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {loading || !data ? (
            <div className="flex items-center justify-center py-10 text-xs text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading ledger...
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Cleared Paid
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold tabular-nums text-emerald-700">
                    {formatMoneyCents(data.summary.clearedCents, currency)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Pending Verify
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold tabular-nums text-amber-700">
                    {formatMoneyCents(data.summary.pendingCents, currency)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Balance Due
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold tabular-nums text-slate-900">
                    {formatMoneyCents(data.summary.balanceCents, currency)}
                  </p>
                </div>
              </div>

              {errorMsg && (
                <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {errorMsg}
                </p>
              )}

              <form
                onSubmit={handleAddPayment}
                className="space-y-3 rounded-lg border border-slate-200 p-4"
              >
                <p className="text-xs font-semibold text-slate-900">
                  Record Payment
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      Amount ({currency})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={amountRand}
                      onChange={(e) => setAmountRand(e.target.value)}
                      className="w-full rounded-md border border-slate-200 px-3 py-1.5 font-mono text-xs tabular-nums text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      Method
                    </label>
                    <select
                      value={method}
                      onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                      className="w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-900"
                    >
                      <option value="eft">SA EFT</option>
                      <option value="payshap">PayShap</option>
                      <option value="payfast">PayFast</option>
                      <option value="cash">Cash</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Bank / proof reference"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    className="w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-900"
                  />
                  <input
                    type="text"
                    placeholder="Internal note (optional)"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-900"
                  />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={markCleared}
                      onChange={(e) => setMarkCleared(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    Mark as cleared immediately
                  </label>
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                  >
                    {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Save Entry</span>
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-900">
                  Recorded Entries ({data.payments.length})
                </p>
                {data.payments.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-200 py-6 text-center text-xs text-slate-500">
                    No payment entries recorded yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {data.payments.map((p) => (
                      <div
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold tabular-nums text-slate-900">
                              {formatMoneyCents(p.amountCents, currency)}
                            </span>
                            <span className="uppercase text-[10px] font-semibold text-slate-500">
                              {p.method}
                            </span>
                            <StatusPill
                              status={
                                p.status === "cleared"
                                  ? "PAID"
                                  : p.status === "pending_verification"
                                    ? "PENDING_VERIFICATION"
                                    : "CREDITED"
                              }
                            />
                          </div>
                          {(p.reference || p.note) && (
                            <p className="mt-0.5 truncate text-[11px] text-slate-500">
                              {[p.reference, p.note].filter(Boolean).join(" - ")}
                            </p>
                          )}
                        </div>
                        {p.status === "pending_verification" && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleReview(p.id, "cleared")}
                              className="inline-flex items-center gap-1 rounded-md bg-[#065f46] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#047857]"
                            >
                              <Check className="h-3 w-3" />
                              Verify
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleReview(p.id, "rejected")}
                              className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
