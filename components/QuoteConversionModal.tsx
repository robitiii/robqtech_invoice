"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { formatMoneyCents } from "@/components/invoice-templates/types";
import { StatusPill } from "@/components/ui/DataTable";
import { splitTotalByPercentages } from "@/lib/invoice-utils";
import { CurrencyCode, PaymentScheduleRow } from "@/types/invoice";

interface QuoteConversionModalProps {
  quoteId: string;
  documentNumber: string;
  currency: CurrencyCode;
  onClose: () => void;
  onConverted: (invoiceId: string, docNumber: string) => void;
}

interface MilestoneInput {
  id: string;
  label: string;
  percentage: number;
  dueLabel: string;
}

export function QuoteConversionModal({
  quoteId,
  documentNumber,
  currency,
  onClose,
  onConverted,
}: QuoteConversionModalProps) {
  const [loading, setLoading] = useState(true);
  const [contractTotalCents, setContractTotalCents] = useState(0);
  const [schedules, setSchedules] = useState<PaymentScheduleRow[]>([]);
  const [mode, setMode] = useState<"full" | "deposit_balance" | "milestones">(
    "deposit_balance"
  );
  const [depositPercent, setDepositPercent] = useState(50);
  const [milestones, setMilestones] = useState<MilestoneInput[]>([
    { id: "m1", label: "Deposit", percentage: 40, dueLabel: "On Acceptance" },
    { id: "m2", label: "Progress", percentage: 30, dueLabel: "Mid-Project" },
    { id: "m3", label: "Handover", percentage: 30, dueLabel: "On Completion" },
  ]);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/quotes/${quoteId}/convert`);
      if (!res.ok) throw new Error("Failed to load quote schedule.");
      const json = (await res.json()) as {
        contractTotalCents: number;
        schedules: PaymentScheduleRow[];
      };
      setContractTotalCents(json.contractTotalCents);
      setSchedules(json.schedules);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Load error.");
    } finally {
      setLoading(false);
    }
  }, [quoteId]);

  useEffect(() => {
    let active = true;
    fetch(`/api/quotes/${quoteId}/convert`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load quote schedule.");
        return (await res.json()) as {
          contractTotalCents: number;
          schedules: PaymentScheduleRow[];
        };
      })
      .then((json) => {
        if (!active) return;
        setContractTotalCents(json.contractTotalCents);
        setSchedules(json.schedules);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : "Load error.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [quoteId]);

  const pctSum = milestones.reduce((a, m) => a + (Number(m.percentage) || 0), 0);
  const previewAmounts = (() => {
    try {
      if (mode === "full") return [contractTotalCents];
      if (mode === "deposit_balance") {
        return splitTotalByPercentages(contractTotalCents, [
          depositPercent,
          100 - depositPercent,
        ]);
      }
      return splitTotalByPercentages(
        contractTotalCents,
        milestones.map((m) => Number(m.percentage) || 0)
      );
    } catch {
      return [];
    }
  })();

  async function handleConvert() {
    setBusy(true);
    setErrorMsg(null);
    try {
      const payload =
        mode === "full"
          ? { mode: "full" }
          : mode === "deposit_balance"
            ? { mode: "deposit_balance", depositPercent }
            : {
                mode: "milestones",
                milestones: milestones.map((m) => ({
                  label: m.label,
                  percentage: Number(m.percentage),
                  dueLabel: m.dueLabel,
                })),
              };
      const res = await fetch(`/api/quotes/${quoteId}/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        invoiceId?: string;
        documentNumber?: string;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.invoiceId) {
        setErrorMsg(json.error ?? "Conversion failed.");
        return;
      }
      onConverted(json.invoiceId, json.documentNumber ?? "");
    } finally {
      setBusy(false);
    }
  }

  async function handleIssueMilestone(scheduleId: string) {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/quotes/${quoteId}/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "issue_milestone", scheduleId }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        invoiceId?: string;
        documentNumber?: string;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.invoiceId) {
        setErrorMsg(json.error ?? "Could not issue milestone.");
        return;
      }
      await load();
      onConverted(json.invoiceId, json.documentNumber ?? "");
    } finally {
      setBusy(false);
    }
  }

  const hasIssuedSchedule = schedules.some((s) => Boolean(s.invoiceId));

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
              Convert Quote / Milestones
            </h2>
            <p className="font-mono text-xs text-slate-500">
              {documentNumber} &middot;{" "}
              {formatMoneyCents(contractTotalCents, currency)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close conversion modal"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center justify-center py-10 text-xs text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading schedule...
            </div>
          ) : (
            <>
              {errorMsg && (
                <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {errorMsg}
                </p>
              )}

              {hasIssuedSchedule ? (
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-slate-900">
                    Active Payment Schedule
                  </p>
                  <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {schedules.map((s) => (
                      <div
                        key={s.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900">
                              {s.label} ({s.percentage}%)
                            </span>
                            <StatusPill
                              status={
                                s.status === "paid"
                                  ? "PAID"
                                  : s.status === "invoiced"
                                    ? "SENT"
                                    : "DRAFT"
                              }
                            />
                          </div>
                          {s.dueLabel && (
                            <p className="text-[11px] text-slate-500">
                              {s.dueLabel}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono font-semibold tabular-nums text-slate-900">
                            {formatMoneyCents(s.amountCents, currency)}
                          </span>
                          {!s.invoiceId && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleIssueMilestone(s.id)}
                              className="rounded-md bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                            >
                              Issue Invoice
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-slate-100 p-1 text-xs font-semibold">
                    {(
                      [
                        { id: "full", label: "100% Full" },
                        { id: "deposit_balance", label: "Deposit + Balance" },
                        { id: "milestones", label: "Custom Milestones" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setMode(opt.id)}
                        className={`rounded-md py-1.5 transition ${
                          mode === opt.id
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {mode === "deposit_balance" && (
                    <div className="space-y-2 rounded-lg border border-slate-200 p-3.5 text-xs">
                      <label className="block font-medium text-slate-700">
                        Deposit Percentage (%)
                      </label>
                      <div className="flex items-center gap-2">
                        {[30, 50, 60].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setDepositPercent(pct)}
                            className={`rounded-md border px-3 py-1 font-mono font-semibold ${
                              depositPercent === pct
                                ? "border-slate-900 bg-slate-900 text-white"
                                : "border-slate-200 text-slate-700"
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                        <input
                          type="number"
                          min={1}
                          max={99}
                          value={depositPercent}
                          onChange={(e) =>
                            setDepositPercent(
                              Math.min(99, Math.max(1, Number(e.target.value) || 50))
                            )
                          }
                          className="w-20 rounded-md border border-slate-200 px-2 py-1 font-mono tabular-nums"
                        />
                      </div>
                      {previewAmounts.length === 2 && (
                        <div className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-[11px] text-slate-600">
                          <div className="flex justify-between">
                            <span>{depositPercent}% Deposit Invoice (issued now)</span>
                            <span className="font-mono font-semibold tabular-nums text-slate-900">
                              {formatMoneyCents(previewAmounts[0], currency)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>{100 - depositPercent}% Final Balance (planned)</span>
                            <span className="font-mono tabular-nums">
                              {formatMoneyCents(previewAmounts[1], currency)}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {mode === "milestones" && (
                    <div className="space-y-2 rounded-lg border border-slate-200 p-3.5 text-xs">
                      {milestones.map((m, i) => (
                        <div
                          key={m.id}
                          className="grid grid-cols-12 items-center gap-2"
                        >
                          <input
                            type="text"
                            value={m.label}
                            onChange={(e) =>
                              setMilestones((prev) =>
                                prev.map((row) =>
                                  row.id === m.id
                                    ? { ...row, label: e.target.value }
                                    : row
                                )
                              )
                            }
                            placeholder="Label"
                            className="col-span-5 rounded-md border border-slate-200 px-2.5 py-1.5"
                          />
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={m.percentage}
                            onChange={(e) =>
                              setMilestones((prev) =>
                                prev.map((row) =>
                                  row.id === m.id
                                    ? {
                                        ...row,
                                        percentage: Number(e.target.value) || 0,
                                      }
                                    : row
                                )
                              )
                            }
                            className="col-span-2 rounded-md border border-slate-200 px-2 py-1.5 font-mono tabular-nums"
                          />
                          <span className="col-span-4 text-right font-mono tabular-nums text-slate-700">
                            {previewAmounts[i] !== undefined
                              ? formatMoneyCents(previewAmounts[i], currency)
                              : "—"}
                          </span>
                          <button
                            type="button"
                            disabled={milestones.length <= 2}
                            onClick={() =>
                              setMilestones((prev) =>
                                prev.filter((row) => row.id !== m.id)
                              )
                            }
                            className="col-span-1 text-rose-500 disabled:opacity-30"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setMilestones((prev) => [
                              ...prev,
                              {
                                id: `m-${Date.now()}`,
                                label: `Milestone ${prev.length + 1}`,
                                percentage: 0,
                                dueLabel: "",
                              },
                            ])
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 hover:text-slate-950"
                        >
                          <Plus className="h-3 w-3" /> Add Milestone
                        </button>
                        <span
                          className={`font-mono text-[11px] font-semibold tabular-nums ${
                            Math.abs(pctSum - 100) < 0.01
                              ? "text-emerald-700"
                              : "text-rose-600"
                          }`}
                        >
                          Total: {pctSum}%
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="rounded-md border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={busy || previewAmounts.length === 0}
                      onClick={handleConvert}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#065f46] px-4 py-2 text-xs font-bold text-white hover:bg-[#047857] disabled:opacity-50"
                    >
                      {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>
                        {mode === "full"
                          ? "Issue Full Invoice"
                          : "Create Schedule & Issue First Invoice"}
                      </span>
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
