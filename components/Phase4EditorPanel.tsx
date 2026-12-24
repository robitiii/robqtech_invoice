"use client";

import React, { useEffect, useState } from "react";
import {
  BookmarkPlus,
  FilePlus2,
  Loader2,
  Lock,
  Plus,
  Trash2,
} from "lucide-react";
import {
  TEMPLATE_LIST,
  formatMoneyCents,
} from "@/components/invoice-templates/types";
import {
  calculateInvoiceTotalsCents,
  splitTotalByPercentages,
} from "@/lib/invoice-utils";
import {
  ContentPreset,
  ContentPresetCategory,
  Invoice,
  MilestoneDraft,
  TemplateKey,
} from "@/types/invoice";

interface Phase4EditorPanelProps {
  invoice: Invoice;
  onChange: (updated: Invoice) => void;
  isSignedIn: boolean;
  onNotify: (msg: string) => void;
}

const inputCls =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#065f46] focus:outline-none focus:ring-2 focus:ring-[#065f46]/15";

export function Phase4EditorPanel({
  invoice,
  onChange,
  isSignedIn,
  onNotify,
}: Phase4EditorPanelProps) {
  const [presets, setPresets] = useState<ContentPreset[]>([]);
  const [savingDefault, setSavingDefault] = useState(false);
  const [issuing, setIssuing] = useState(false);
  const [creatingCn, setCreatingCn] = useState(false);
  const [presetTitle, setPresetTitle] = useState("");
  const [savingPresetCat, setSavingPresetCat] =
    useState<ContentPresetCategory | null>(null);

  const isLocked = Boolean(invoice.issuedAt);
  const isSaved = Boolean(invoice.id && invoice.id !== "draft-default");
  const mode = invoice.editorMode ?? "quick";
  const activeTemplate: TemplateKey = invoice.templateKey ?? "clean";
  const totalsCents = calculateInvoiceTotalsCents(invoice);
  const milestones = invoice.milestones ?? [];

  useEffect(() => {
    if (!isSignedIn) return;
    let active = true;
    fetch("/api/presets")
      .then((r) =>
        r.ok ? (r.json() as Promise<{ presets?: ContentPreset[] }>) : null
      )
      .then((data) => {
        if (active && data?.presets) setPresets(data.presets);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isSignedIn]);

  const milestoneSplit = (() => {
    if (milestones.length === 0) return [];
    try {
      return splitTotalByPercentages(
        totalsCents.totalCents,
        milestones.map((m) => Number(m.percentage) || 0)
      );
    } catch {
      return [];
    }
  })();

  const milestonePctSum = milestones.reduce(
    (sum, m) => sum + (Number(m.percentage) || 0),
    0
  );

  async function handleSaveDefaultTemplate() {
    if (!isSignedIn) {
      onNotify("Sign in to save a default template for future drafts.");
      return;
    }
    setSavingDefault(true);
    try {
      const docType =
        invoice.documentType === "QUOTE"
          ? "QUOTE"
          : invoice.documentType === "CREDIT_NOTE"
            ? "CREDIT_NOTE"
            : "INVOICE";
      const res = await fetch("/api/templates", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docType,
          presetKey: activeTemplate,
          accentColor: invoice.accentColor,
        }),
      });
      if (!res.ok) {
        onNotify("Could not save default template.");
        return;
      }
      onNotify(
        `Saved ${activeTemplate.toUpperCase()} as default for new ${docType.replace("_", " ").toLowerCase()} drafts.`
      );
    } finally {
      setSavingDefault(false);
    }
  }

  async function handleIssueAndLock() {
    if (!isSignedIn || !isSaved) {
      onNotify("Save this draft to the cloud first, then click Issue & Lock.");
      return;
    }
    setIssuing(true);
    try {
      const res = await fetch(`/api/invoices/${invoice.id}/issue`, {
        method: "POST",
      });
      const json = (await res.json()) as {
        ok?: boolean;
        invoice?: Invoice;
        documentNumber?: string;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.invoice) {
        onNotify(json.error ?? "Could not issue document.");
        return;
      }
      onChange(json.invoice);
      onNotify(`Issued and locked as ${json.documentNumber}.`);
    } finally {
      setIssuing(false);
    }
  }

  async function handleIssueCreditNote() {
    if (!isSignedIn || !isSaved) return;
    setCreatingCn(true);
    try {
      const res = await fetch(`/api/invoices/${invoice.id}/credit-note`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: `Credit adjustment for ${invoice.documentNumber}`,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        creditNote?: Invoice;
        documentNumber?: string;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.creditNote) {
        onNotify(json.error ?? "Could not create credit note.");
        return;
      }
      onChange(json.creditNote);
      onNotify(`Issued Credit Note ${json.documentNumber}.`);
    } finally {
      setCreatingCn(false);
    }
  }

  async function handleSavePreset(category: ContentPresetCategory, body: string) {
    if (!isSignedIn) {
      onNotify("Sign in to save reusable presets.");
      return;
    }
    if (!body.trim()) {
      onNotify("Enter some text before saving as a preset.");
      return;
    }
    const title = presetTitle.trim() || `${category.replace("_", " ")} preset`;
    setSavingPresetCat(category);
    try {
      const res = await fetch("/api/presets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, title, body }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        preset?: ContentPreset;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.preset) {
        onNotify(json.error ?? "Could not save preset.");
        return;
      }
      setPresets((prev) => [json.preset!, ...prev]);
      setPresetTitle("");
      onNotify(`Saved preset "${json.preset.title}".`);
    } finally {
      setSavingPresetCat(null);
    }
  }

  function applyMilestonePreset(kind: "100" | "50_50" | "40_30_30") {
    let next: MilestoneDraft[] = [];
    if (kind === "100") {
      next = [];
    } else if (kind === "50_50") {
      next = [
        { id: "ms-1", label: "Deposit", percentage: 50, dueLabel: "On Receipt" },
        { id: "ms-2", label: "Balance", percentage: 50, dueLabel: "On Completion" },
      ];
    } else {
      next = [
        { id: "ms-1", label: "Deposit", percentage: 40, dueLabel: "On Acceptance" },
        { id: "ms-2", label: "Progress", percentage: 30, dueLabel: "Mid-Project" },
        { id: "ms-3", label: "Handover", percentage: 30, dueLabel: "On Completion" },
      ];
    }
    onChange({ ...invoice, milestones: next });
  }

  const scopePresets = presets.filter((p) => p.category === "scope");
  const termsPresets = presets.filter(
    (p) => p.category === "terms" || p.category === "payment_terms"
  );

  return (
    <div className="mb-3 space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
      {/* Row 1: Template Switcher + Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-semibold">
            {TEMPLATE_LIST.map((tpl) => {
              const active = activeTemplate === tpl.key;
              return (
                <button
                  key={tpl.key}
                  type="button"
                  disabled={isLocked}
                  onClick={() => onChange({ ...invoice, templateKey: tpl.key })}
                  className={`rounded px-2.5 py-1 transition disabled:opacity-60 ${
                    active
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tpl.name}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            disabled={savingDefault || isLocked}
            onClick={handleSaveDefaultTemplate}
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
          >
            {savingDefault ? "Saving..." : "Set Default"}
          </button>
        </div>

        <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => onChange({ ...invoice, editorMode: "quick" })}
            className={`rounded px-2.5 py-1 transition ${
              mode === "quick"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Quick Mode
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...invoice, editorMode: "service" })}
            className={`rounded px-2.5 py-1 transition ${
              mode === "service"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Service Mode
          </button>
        </div>
      </div>

      {/* Row 2: Issue & Lock / Credit Note status bar */}
      {isLocked ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
          <div className="flex items-center gap-2 text-slate-700">
            <Lock className="h-3.5 w-3.5 text-slate-500" />
            <span>
              <strong>Issued &amp; Locked</strong> ({invoice.documentNumber})
              {invoice.snapshotHash && (
                <span className="ml-1.5 font-mono text-[10px] text-slate-500">
                  SHA-256 {invoice.snapshotHash.slice(0, 10)}
                </span>
              )}
            </span>
          </div>
          {invoice.documentType !== "QUOTE" &&
            invoice.documentType !== "CREDIT_NOTE" &&
            invoice.status !== "CREDITED" && (
              <button
                type="button"
                disabled={creatingCn}
                onClick={handleIssueCreditNote}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
              >
                {creatingCn ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <FilePlus2 className="h-3 w-3" />
                )}
                <span>Issue Credit Note</span>
              </button>
            )}
        </div>
      ) : (
        isSaved && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-[11px]">
            <span className="text-slate-600">
              Draft number stays unallocated until you issue and lock this document.
            </span>
            <button
              type="button"
              disabled={issuing}
              onClick={handleIssueAndLock}
              className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {issuing ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Lock className="h-3 w-3" />
              )}
              <span>Issue &amp; Lock</span>
            </button>
          </div>
        )
      )}

      {/* Expandable Service / Project Mode Fields */}
      {mode === "service" && (
        <div className="space-y-3 border-t border-slate-100 pt-3 text-xs">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Project Ref
              </label>
              <input
                type="text"
                disabled={isLocked}
                placeholder="e.g. PRJ-SOLAR-04"
                value={invoice.projectRef ?? ""}
                onChange={(e) =>
                  onChange({ ...invoice, projectRef: e.target.value })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Client PO #
              </label>
              <input
                type="text"
                disabled={isLocked}
                placeholder="e.g. PO-2026-8812"
                value={invoice.poNumber}
                onChange={(e) =>
                  onChange({ ...invoice, poNumber: e.target.value })
                }
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Quote Valid Until
              </label>
              <input
                type="date"
                disabled={isLocked}
                value={invoice.validUntil ?? invoice.dueDate}
                onChange={(e) =>
                  onChange({ ...invoice, validUntil: e.target.value })
                }
                className={inputCls}
              />
            </div>
          </div>

          {/* Scope Narrative + Preset Picker */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-[11px] font-medium text-slate-600">
                Scope Narrative
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {scopePresets.length > 0 && (
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const found = scopePresets.find(
                        (p) => p.id === e.target.value
                      );
                      if (found) {
                        onChange({ ...invoice, scopeNarrative: found.body });
                      }
                      e.target.value = "";
                    }}
                    className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700"
                  >
                    <option value="">Insert scope preset...</option>
                    {scopePresets.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="text"
                  placeholder="Preset title"
                  value={presetTitle}
                  onChange={(e) => setPresetTitle(e.target.value)}
                  className="w-28 rounded-md border border-slate-200 px-2 py-0.5 text-[11px]"
                />
                <button
                  type="button"
                  disabled={savingPresetCat === "scope"}
                  onClick={() =>
                    handleSavePreset("scope", invoice.scopeNarrative ?? "")
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  <BookmarkPlus className="h-3 w-3" />
                  <span>Save</span>
                </button>
              </div>
            </div>
            <textarea
              rows={2}
              disabled={isLocked}
              placeholder="Summarize deliverables, assumptions, and exclusions..."
              value={invoice.scopeNarrative ?? ""}
              onChange={(e) =>
                onChange({ ...invoice, scopeNarrative: e.target.value })
              }
              className={inputCls}
            />
          </div>

          {/* Payment Terms Preset Picker */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-[11px] font-medium text-slate-600">
                Payment Terms Block
              </label>
              <div className="flex items-center gap-1.5">
                {termsPresets.length > 0 && (
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const found = termsPresets.find(
                        (p) => p.id === e.target.value
                      );
                      if (found) {
                        onChange({ ...invoice, paymentTerms: found.body });
                      }
                      e.target.value = "";
                    }}
                    className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700"
                  >
                    <option value="">Insert terms preset...</option>
                    {termsPresets.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  disabled={savingPresetCat === "payment_terms"}
                  onClick={() =>
                    handleSavePreset(
                      "payment_terms",
                      invoice.paymentTerms ?? ""
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  <BookmarkPlus className="h-3 w-3" />
                  <span>Save</span>
                </button>
              </div>
            </div>
            <textarea
              rows={2}
              disabled={isLocked}
              placeholder="e.g. 50% deposit secures booking; balance due prior to handover."
              value={invoice.paymentTerms ?? ""}
              onChange={(e) =>
                onChange({ ...invoice, paymentTerms: e.target.value })
              }
              className={inputCls}
            />
          </div>

          {/* Deposit / Milestone Planner */}
          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-700">
                Milestone / Deposit Planner
              </span>
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: "100", label: "100%" },
                    { id: "50_50", label: "50/50" },
                    { id: "40_30_30", label: "40/30/30" },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    disabled={isLocked}
                    onClick={() => applyMilestonePreset(p.id)}
                    className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[10.5px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {milestones.length > 0 && (
              <div className="space-y-1.5">
                {milestones.map((m, idx) => (
                  <div
                    key={m.id}
                    className="grid grid-cols-12 items-center gap-1.5"
                  >
                    <input
                      type="text"
                      disabled={isLocked}
                      value={m.label}
                      onChange={(e) =>
                        onChange({
                          ...invoice,
                          milestones: milestones.map((row) =>
                            row.id === m.id
                              ? { ...row, label: e.target.value }
                              : row
                          ),
                        })
                      }
                      className="col-span-5 rounded border border-slate-200 bg-white px-2 py-1 text-[11px]"
                    />
                    <input
                      type="number"
                      min={1}
                      max={100}
                      disabled={isLocked}
                      value={m.percentage}
                      onChange={(e) =>
                        onChange({
                          ...invoice,
                          milestones: milestones.map((row) =>
                            row.id === m.id
                              ? {
                                  ...row,
                                  percentage: Number(e.target.value) || 0,
                                }
                              : row
                          ),
                        })
                      }
                      className="col-span-2 rounded border border-slate-200 bg-white px-2 py-1 font-mono text-[11px] tabular-nums"
                    />
                    <span className="col-span-4 text-right font-mono text-[11px] tabular-nums text-slate-700">
                      {milestoneSplit[idx] !== undefined
                        ? formatMoneyCents(milestoneSplit[idx], invoice.currency)
                        : "—"}
                    </span>
                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() =>
                        onChange({
                          ...invoice,
                          milestones: milestones.filter((r) => r.id !== m.id),
                        })
                      }
                      className="col-span-1 text-rose-500 disabled:opacity-30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-0.5 text-[11px]">
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() =>
                      onChange({
                        ...invoice,
                        milestones: [
                          ...milestones,
                          {
                            id: `ms-${Date.now()}`,
                            label: `Milestone ${milestones.length + 1}`,
                            percentage: 0,
                            dueLabel: "",
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-slate-950"
                  >
                    <Plus className="h-3 w-3" /> Add Row
                  </button>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      Math.abs(milestonePctSum - 100) < 0.01
                        ? "text-emerald-700"
                        : "text-rose-600"
                    }`}
                  >
                    Total: {milestonePctSum}%
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* External Proposal PDF / Deck Link */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                External Proposal / Deck URL (HTTPS)
              </label>
              <input
                type="url"
                disabled={isLocked}
                placeholder="https://canva.com/... or Google Drive link"
                value={invoice.externalProposalUrl ?? ""}
                onChange={(e) =>
                  onChange({ ...invoice, externalProposalUrl: e.target.value })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Attachment Label
              </label>
              <input
                type="text"
                disabled={isLocked}
                placeholder="e.g. View Sales Proposal Deck"
                value={invoice.externalProposalLabel ?? ""}
                onChange={(e) =>
                  onChange({
                    ...invoice,
                    externalProposalLabel: e.target.value,
                  })
                }
                className={inputCls}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
