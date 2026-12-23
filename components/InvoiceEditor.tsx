"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Building2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Eraser,
  FileText,
  ImagePlus,
  Landmark,
  Lock,
  Plus,
  Receipt,
  RefreshCw,
  Trash2,
  Upload,
  UserCheck,
  X,
} from "lucide-react";
import {
  ACCENT_SWATCHES,
  CURRENCY_OPTIONS,
  calculateInvoiceTotals,
  computeDueDate,
  formatCurrency,
  incrementDocumentNumber,
} from "@/lib/invoice-utils";
import {
  CurrencyCode,
  DiscountType,
  DocumentStatus,
  DocumentType,
  DueDatePreset,
  Invoice,
  LineItem,
  ProFeatureKey,
  SavedClient,
  UserEntitlements,
} from "@/types/invoice";

interface InvoiceEditorProps {
  invoice: Invoice;
  onChange: (updated: Invoice) => void;
  onClearSample: () => void;
  onRestoreSample: () => void;
  onOpenProModal: (feature: ProFeatureKey) => void;
  entitlements: UserEntitlements | null;
  savedClients: SavedClient[];
  onSaveCurrentClient: () => void;
  bannerDismissed: boolean;
  onDismissBanner: () => void;
}

type SectionKey =
  | "branding"
  | "parties"
  | "items"
  | "payment"
  | "notes";

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#065f46] focus:outline-none focus:ring-2 focus:ring-[#065f46]/15";

const labelClass =
  "block text-xs font-semibold text-slate-700 mb-1";

export function InvoiceEditor({
  invoice,
  onChange,
  onClearSample,
  onRestoreSample,
  onOpenProModal,
  entitlements,
  savedClients,
  onSaveCurrentClient,
  bannerDismissed,
  onDismissBanner,
}: InvoiceEditorProps) {
  const canUseClientDirectory = Boolean(entitlements?.canUseClientDirectory);
  const canEmbedPayNow = Boolean(entitlements?.canEmbedPayNow);
  const canRemoveBranding = Boolean(entitlements?.canRemoveBranding);
  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    branding: true,
    parties: true,
    items: true,
    payment: false,
    notes: false,
  });

  const totals = calculateInvoiceTotals(invoice);

  function toggleSection(key: SectionKey) {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function updateField<K extends keyof Invoice>(key: K, value: Invoice[K]) {
    onChange({ ...invoice, [key]: value });
  }

  function updateSender<K extends keyof Invoice["sender"]>(
    key: K,
    value: Invoice["sender"][K]
  ) {
    onChange({
      ...invoice,
      sender: { ...invoice.sender, [key]: value },
    });
  }

  function updateClient<K extends keyof Invoice["client"]>(
    key: K,
    value: Invoice["client"][K]
  ) {
    onChange({
      ...invoice,
      client: { ...invoice.client, [key]: value },
    });
  }

  function handleDocumentTypeChange(nextType: DocumentType) {
    const nextVat =
      nextType === "TAX_INVOICE"
        ? true
        : nextType === "INVOICE"
          ? false
          : invoice.vatRegistered;
    let nextNumber = invoice.documentNumber;
    if (nextType === "QUOTE" && nextNumber.startsWith("INV-")) {
      nextNumber = nextNumber.replace(/^INV-/, "QTE-");
    } else if (
      nextType !== "QUOTE" &&
      (nextNumber.startsWith("QTE-") || nextNumber.startsWith("QT-"))
    ) {
      nextNumber = nextNumber.replace(/^(QTE|QT)-/, "INV-");
    }
    onChange({
      ...invoice,
      documentType: nextType,
      vatRegistered: nextVat,
      documentNumber: nextNumber,
    });
  }

  function handleVatToggle(enabled: boolean) {
    let nextDocType = invoice.documentType;
    if (invoice.documentType !== "QUOTE") {
      nextDocType = enabled ? "TAX_INVOICE" : "INVOICE";
    }
    onChange({
      ...invoice,
      vatRegistered: enabled,
      documentType: nextDocType,
    });
  }

  function handleConvertQuoteToInvoice() {
    const nextNumber = invoice.documentNumber.startsWith("QTE-")
      ? invoice.documentNumber.replace(/^QTE-/, "INV-")
      : incrementDocumentNumber(invoice.documentNumber);
    onChange({
      ...invoice,
      documentType: invoice.vatRegistered ? "TAX_INVOICE" : "INVOICE",
      documentNumber: nextNumber,
      status: "DRAFT",
    });
  }

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      alert("Please choose a logo image smaller than 1 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateSender("logoDataUrl", reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleIssueDateChange(date: string) {
    const nextDue =
      invoice.dueDatePreset === "CUSTOM"
        ? invoice.dueDate
        : computeDueDate(date, invoice.dueDatePreset);
    onChange({
      ...invoice,
      issueDate: date,
      dueDate: nextDue,
    });
  }

  function handlePresetChange(preset: DueDatePreset) {
    onChange({
      ...invoice,
      dueDatePreset: preset,
      dueDate:
        preset === "CUSTOM"
          ? invoice.dueDate
          : computeDueDate(invoice.issueDate, preset),
    });
  }

  function addItem() {
    const newItem: LineItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      description: "",
      quantity: 1,
      unitRate: 0,
      taxable: true,
    };
    onChange({ ...invoice, items: [...invoice.items, newItem] });
  }

  function updateItem(id: string, patch: Partial<LineItem>) {
    onChange({
      ...invoice,
      items: invoice.items.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  }

  function removeItem(id: string) {
    if (invoice.items.length <= 1) return;
    onChange({
      ...invoice,
      items: invoice.items.filter((item) => item.id !== id),
    });
  }

  function moveItem(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= invoice.items.length) return;
    const copy = [...invoice.items];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange({ ...invoice, items: copy });
  }

  return (
    <div className="space-y-4">
      {/* Top Quick Bar: Clear / Restore Sample */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <p className="text-xs font-medium text-slate-600">
            Live editor &mdash; changes update your A4 PDF preview instantly
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClearSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <Eraser className="h-3.5 w-3.5 text-slate-500" />
            <span>Clear Sample Data</span>
          </button>
          <button
            type="button"
            onClick={onRestoreSample}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            title="Load sample South African invoice"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Sample</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: Branding, Document Type, Metadata & SARS VAT */}
      <AccordionCard
        title="Branding, Metadata & SARS VAT"
        icon={<FileText className="h-4 w-4 text-[#065f46]" />}
        isOpen={openSections.branding}
        onToggle={() => toggleSection("branding")}
      >
        <div className="space-y-4">
          {/* Document Type & Quote Conversion */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100/70 p-0.5">
              {(
                [
                  { id: "INVOICE", label: "Invoice" },
                  { id: "TAX_INVOICE", label: "Tax Invoice" },
                  { id: "QUOTE", label: "Quote / Estimate" },
                ] as { id: DocumentType; label: string }[]
              ).map((tab) => {
                const active = invoice.documentType === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleDocumentTypeChange(tab.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-white text-[#0f172a] shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {invoice.documentType === "QUOTE" && (
              <button
                type="button"
                onClick={handleConvertQuoteToInvoice}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#065f46] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#047857]"
              >
                <ArrowRight className="h-3.5 w-3.5" />
                <span>Convert Quote to Invoice</span>
              </button>
            )}
          </div>

          {/* SARS VAT Toggle */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-slate-900">
                  VAT Registered (15% SARS VAT)
                </p>
                <p className="text-[11px] text-slate-500">
                  Switches heading to &ldquo;TAX INVOICE&rdquo; and calculates
                  15% VAT on taxable items.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={invoice.vatRegistered}
                aria-label="Toggle 15% SARS VAT registration"
                onClick={() => handleVatToggle(!invoice.vatRegistered)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-[#065f46] focus:ring-offset-2 ${
                  invoice.vatRegistered ? "bg-[#065f46]" : "bg-slate-300"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                    invoice.vatRegistered ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {invoice.vatRegistered && (
              <div className="mt-3 grid gap-3 border-t border-slate-200 pt-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="sender-vat" className={labelClass}>
                    Your 10-Digit SARS VAT Number
                  </label>
                  <input
                    id="sender-vat"
                    type="text"
                    maxLength={10}
                    placeholder="e.g. 4123456789"
                    value={invoice.sender.vatNumber}
                    onChange={(e) => updateSender("vatNumber", e.target.value)}
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label htmlFor="client-vat" className={labelClass}>
                    Client VAT Number (Optional)
                  </label>
                  <input
                    id="client-vat"
                    type="text"
                    maxLength={10}
                    placeholder="Required if total > R5,000"
                    value={invoice.client.vatNumber}
                    onChange={(e) => updateClient("vatNumber", e.target.value)}
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>
            )}

            {totals.requiresFullTaxInvoiceDetails && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>
                  <strong>SARS Full Tax Invoice (&gt; R5,000):</strong> Since
                  this Tax Invoice exceeds R5,000, SARS requires your{" "}
                  <strong>client&apos;s physical address</strong> and{" "}
                  <strong>VAT registration number</strong> (if VAT registered).
                </span>
              </div>
            )}
          </div>

          {/* Number, Status, Currency, PO */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="doc-number" className={labelClass}>
                Document Number
              </label>
              <div className="flex gap-1.5">
                <input
                  id="doc-number"
                  type="text"
                  value={invoice.documentNumber}
                  onChange={(e) =>
                    updateField("documentNumber", e.target.value)
                  }
                  className={`${inputClass} font-mono`}
                />
                <button
                  type="button"
                  onClick={() =>
                    updateField(
                      "documentNumber",
                      incrementDocumentNumber(invoice.documentNumber)
                    )
                  }
                  title="Increment document number"
                  className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
                >
                  +1
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="doc-status" className={labelClass}>
                Status Badge
              </label>
              <select
                id="doc-status"
                value={invoice.status}
                onChange={(e) =>
                  updateField("status", e.target.value as DocumentStatus)
                }
                className={inputClass}
              >
                <option value="DRAFT">DRAFT</option>
                <option value="SENT">SENT</option>
                <option value="PAID">PAID</option>
                <option value="OVERDUE">OVERDUE</option>
              </select>
            </div>

            <div>
              <label htmlFor="currency-select" className={labelClass}>
                Currency
              </label>
              <select
                id="currency-select"
                value={invoice.currency}
                onChange={(e) =>
                  updateField("currency", e.target.value as CurrencyCode)
                }
                className={inputClass}
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="po-number" className={labelClass}>
                PO / Reference #
              </label>
              <input
                id="po-number"
                type="text"
                placeholder="e.g. PO-2026-084"
                value={invoice.poNumber}
                onChange={(e) => updateField("poNumber", e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="issue-date" className={labelClass}>
                Issue Date
              </label>
              <input
                id="issue-date"
                type="date"
                value={invoice.issueDate}
                onChange={(e) => handleIssueDateChange(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="due-date" className={labelClass}>
                {invoice.documentType === "QUOTE" ? "Valid Until" : "Due Date"}
              </label>
              <input
                id="due-date"
                type="date"
                value={invoice.dueDate}
                onChange={(e) =>
                  onChange({
                    ...invoice,
                    dueDate: e.target.value,
                    dueDatePreset: "CUSTOM",
                  })
                }
                className={inputClass}
              />
            </div>
          </div>

          {/* Due Date Quick Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-medium text-slate-500">
              Terms:
            </span>
            {(
              [
                { id: "ON_RECEIPT", label: "Due on Receipt" },
                { id: "NET_7", label: "Net 7" },
                { id: "NET_14", label: "Net 14" },
                { id: "NET_30", label: "Net 30" },
              ] as { id: DueDatePreset; label: string }[]
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePresetChange(preset.id)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                  invoice.dueDatePreset === preset.id
                    ? "border-[#065f46] bg-emerald-50 text-[#065f46]"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Logo & Accent Color */}
          <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <div>
              <span className={labelClass}>Business Logo (Pro)</span>
              {entitlements?.plan === "PRO" ? (
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
                    <Upload className="h-3.5 w-3.5 text-slate-500" />
                    <span>
                      {invoice.sender.logoDataUrl ? "Change Logo" : "Upload Logo"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="sr-only"
                    />
                  </label>
                  {invoice.sender.logoDataUrl ? (
                    <button
                      type="button"
                      onClick={() => updateSender("logoDataUrl", null)}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                    >
                      Remove
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <ImagePlus className="h-3.5 w-3.5" />
                      PNG/SVG &lt; 1MB
                    </span>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenProModal("UPGRADE_CTA")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-xs font-semibold text-[#0369a1] transition hover:bg-sky-100"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>Upgrade to Pro to Upload Logo</span>
                </button>
              )}
            </div>

            <div>
              <span className={labelClass}>Invoice Accent Color</span>
              <div className="flex flex-wrap items-center gap-2">
                {ACCENT_SWATCHES.map((swatch) => {
                  const selected =
                    invoice.accentColor.toLowerCase() ===
                    swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.name}
                      aria-label={`Select ${swatch.name} accent color`}
                      onClick={() => updateField("accentColor", swatch.hex)}
                      className={`h-7 w-7 rounded-full transition ${
                        selected
                          ? "ring-2 ring-slate-900 ring-offset-2"
                          : "ring-1 ring-slate-200 hover:scale-105"
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  );
                })}
                <input
                  type="color"
                  aria-label="Custom hex accent color"
                  value={invoice.accentColor}
                  onChange={(e) => updateField("accentColor", e.target.value)}
                  className="h-7 w-8 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
                />
              </div>
            </div>
          </div>
        </div>
      </AccordionCard>

      {/* SECTION 2: From (Sender) & Bill To (Client) */}
      <AccordionCard
        title="Business (From) & Client (Bill To)"
        icon={<Building2 className="h-4 w-4 text-[#065f46]" />}
        isOpen={openSections.parties}
        onToggle={() => toggleSection("parties")}
      >
        <div className="grid gap-6 md:grid-cols-2">
          {/* Sender */}
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              From (Your Business)
            </p>
            <div>
              <label htmlFor="sender-name" className={labelClass}>
                Business Name
              </label>
              <input
                id="sender-name"
                type="text"
                placeholder="Your Company (Pty) Ltd"
                value={invoice.sender.name}
                onChange={(e) => updateSender("name", e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div>
                <label htmlFor="sender-email" className={labelClass}>
                  Email
                </label>
                <input
                  id="sender-email"
                  type="email"
                  placeholder="accounts@company.co.za"
                  value={invoice.sender.email}
                  onChange={(e) => updateSender("email", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="sender-phone" className={labelClass}>
                  Phone
                </label>
                <input
                  id="sender-phone"
                  type="text"
                  placeholder="+27 21 555 0148"
                  value={invoice.sender.phone}
                  onChange={(e) => updateSender("phone", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label htmlFor="sender-address" className={labelClass}>
                Physical Address
              </label>
              <textarea
                id="sender-address"
                rows={2}
                placeholder="Street address, City, Postal Code"
                value={invoice.sender.address}
                onChange={(e) => updateSender("address", e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {/* Client */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Bill To (Client)
              </p>
              <button
                type="button"
                onClick={() =>
                  canUseClientDirectory
                    ? onSaveCurrentClient()
                    : onOpenProModal("CLIENT_DIRECTORY")
                }
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                <UserCheck className="h-3 w-3 text-[#065f46]" />
                <span>Save to Directory</span>
                {!canUseClientDirectory && (
                  <Lock className="h-2.5 w-2.5 text-amber-600" />
                )}
              </button>
            </div>
            {canUseClientDirectory && savedClients.length > 0 && (
              <div>
                <label htmlFor="client-autofill" className={labelClass}>
                  Autofill Saved Client
                </label>
                <select
                  id="client-autofill"
                  defaultValue=""
                  onChange={(e) => {
                    const picked = savedClients.find(
                      (c) => c.id === e.target.value
                    );
                    if (!picked) return;
                    onChange({
                      ...invoice,
                      client: {
                        name: picked.name,
                        email: picked.email,
                        phone: picked.phone,
                        address: picked.address,
                        vatNumber: picked.vatNumber,
                      },
                    });
                  }}
                  className={inputClass}
                >
                  <option value="">Choose a saved client...</option>
                  {savedClients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label htmlFor="client-name" className={labelClass}>
                Client / Company Name
              </label>
              <input
                id="client-name"
                type="text"
                placeholder="Client Business Name"
                value={invoice.client.name}
                onChange={(e) => updateClient("name", e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div>
                <label htmlFor="client-email" className={labelClass}>
                  Client Email
                </label>
                <input
                  id="client-email"
                  type="email"
                  placeholder="billing@client.co.za"
                  value={invoice.client.email}
                  onChange={(e) => updateClient("email", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="client-phone" className={labelClass}>
                  Client Phone
                </label>
                <input
                  id="client-phone"
                  type="text"
                  placeholder="+27 11 555 0192"
                  value={invoice.client.phone}
                  onChange={(e) => updateClient("phone", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label htmlFor="client-address" className={labelClass}>
                Client Address
              </label>
              <textarea
                id="client-address"
                rows={2}
                placeholder="Client physical address"
                value={invoice.client.address}
                onChange={(e) => updateClient("address", e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
        </div>
      </AccordionCard>

      {/* SECTION 3: Line Items, Discount & Deposit */}
      <AccordionCard
        title={`Line Items (${invoice.items.length})`}
        icon={<Receipt className="h-4 w-4 text-[#065f46]" />}
        isOpen={openSections.items}
        onToggle={() => toggleSection("items")}
      >
        <div className="space-y-3">
          {invoice.items.map((item, idx) => {
            const lineTotal =
              (Number(item.quantity) || 0) * (Number(item.unitRate) || 0);
            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-3"
              >
                <div className="grid gap-2.5 sm:grid-cols-12">
                  <div className="sm:col-span-6">
                    <label className={labelClass}>Description</label>
                    <input
                      type="text"
                      placeholder="Service or product description"
                      value={item.description}
                      onChange={(e) =>
                        updateItem(item.id, { description: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:col-span-4">
                    <div>
                      <label className={labelClass}>Qty</label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={item.quantity}
                        onChange={(e) =>
                          updateItem(item.id, {
                            quantity: parseFloat(e.target.value) || 0,
                          })
                        }
                        className={`${inputClass} font-mono tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Unit Rate</label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={item.unitRate}
                        onChange={(e) =>
                          updateItem(item.id, {
                            unitRate: parseFloat(e.target.value) || 0,
                          })
                        }
                        className={`${inputClass} font-mono tabular-nums`}
                      />
                    </div>
                  </div>
                  <div className="flex items-end justify-between sm:col-span-2 sm:flex-col sm:items-end">
                    <span className="text-[11px] font-medium text-slate-500">
                      Total
                    </span>
                    <span className="font-mono text-sm font-bold tabular-nums text-slate-900">
                      {formatCurrency(lineTotal, invoice.currency)}
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between border-t border-slate-200/70 pt-2">
                  <div className="flex items-center gap-3">
                    {invoice.vatRegistered && (
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600">
                        <input
                          type="checkbox"
                          checked={item.taxable}
                          onChange={(e) =>
                            updateItem(item.id, { taxable: e.target.checked })
                          }
                          className="h-3.5 w-3.5 rounded border-slate-300 text-[#065f46] focus:ring-[#065f46]"
                        />
                        <span>15% VAT Taxable</span>
                      </label>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Move item up"
                      className="rounded p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === invoice.items.length - 1}
                      aria-label="Move item down"
                      className="rounded p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      disabled={invoice.items.length <= 1}
                      aria-label="Remove line item"
                      className="rounded p-1 text-rose-500 transition hover:bg-rose-50 disabled:opacity-30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={addItem}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-white py-2.5 text-xs font-semibold text-slate-700 transition hover:border-[#065f46] hover:bg-emerald-50/40 hover:text-[#065f46]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Line Item</span>
          </button>

          {/* Discount & Deposit */}
          <div className="grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
            <div>
              <label htmlFor="discount-val" className={labelClass}>
                Discount
              </label>
              <div className="flex gap-1.5">
                <select
                  aria-label="Discount type"
                  value={invoice.discountType}
                  onChange={(e) =>
                    updateField("discountType", e.target.value as DiscountType)
                  }
                  className="w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700"
                >
                  <option value="PERCENTAGE">%</option>
                  <option value="FIXED">{invoice.currency}</option>
                </select>
                <input
                  id="discount-val"
                  type="number"
                  min={0}
                  step="any"
                  value={invoice.discountValue}
                  onChange={(e) =>
                    updateField(
                      "discountValue",
                      parseFloat(e.target.value) || 0
                    )
                  }
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="amount-paid" className={labelClass}>
                Deposit / Amount Paid
              </label>
              <input
                id="amount-paid"
                type="number"
                min={0}
                step="any"
                value={invoice.amountPaid}
                onChange={(e) =>
                  updateField("amountPaid", parseFloat(e.target.value) || 0)
                }
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>
        </div>
      </AccordionCard>

      {/* SECTION 4: South African Payment & EFT Details */}
      <AccordionCard
        title="Payment & South African EFT Details"
        icon={<Landmark className="h-4 w-4 text-[#065f46]" />}
        isOpen={openSections.payment}
        onToggle={() => toggleSection("payment")}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">
              Show EFT Banking Block on Invoice
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={invoice.sender.showEftDetails}
              onClick={() =>
                updateSender("showEftDetails", !invoice.sender.showEftDetails)
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                invoice.sender.showEftDetails ? "bg-[#065f46]" : "bg-slate-300"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                  invoice.sender.showEftDetails
                    ? "translate-x-5"
                    : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {invoice.sender.showEftDetails && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="bank-name" className={labelClass}>
                  Bank Name
                </label>
                <input
                  id="bank-name"
                  type="text"
                  placeholder="e.g. First National Bank (FNB)"
                  value={invoice.sender.bankName}
                  onChange={(e) => updateSender("bankName", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="account-holder" className={labelClass}>
                  Account Holder
                </label>
                <input
                  id="account-holder"
                  type="text"
                  placeholder="Account holder name"
                  value={invoice.sender.accountHolder}
                  onChange={(e) =>
                    updateSender("accountHolder", e.target.value)
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="account-number" className={labelClass}>
                  Account Number
                </label>
                <input
                  id="account-number"
                  type="text"
                  placeholder="6284 9102 334"
                  value={invoice.sender.accountNumber}
                  onChange={(e) =>
                    updateSender("accountNumber", e.target.value)
                  }
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label htmlFor="branch-code" className={labelClass}>
                  Branch Code
                </label>
                <input
                  id="branch-code"
                  type="text"
                  placeholder="250655"
                  value={invoice.sender.branchCode}
                  onChange={(e) => updateSender("branchCode", e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="payshap-id" className={labelClass}>
                  PayShap ID (Cellphone / Proxy)
                </label>
                <input
                  id="payshap-id"
                  type="text"
                  placeholder="e.g. 0825550148@fnb"
                  value={invoice.sender.payShapId}
                  onChange={(e) => updateSender("payShapId", e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>
          )}

          {/* Pro Pay Now Link Gate */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CreditCard className="h-4 w-4 text-[#065f46]" />
                <div>
                  <p className="text-xs font-semibold text-slate-800">
                    Embed &lsquo;Pay Now&rsquo; Link (PayFast / Yoco)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Let clients pay instantly from their hosted invoice
                  </p>
                </div>
              </div>
              {canEmbedPayNow ? (
                <button
                  type="button"
                  role="switch"
                  aria-checked={invoice.payNowEnabled}
                  onClick={() =>
                    updateField("payNowEnabled", !invoice.payNowEnabled)
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    invoice.payNowEnabled ? "bg-[#065f46]" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                      invoice.payNowEnabled ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenProModal("PAY_NOW_LINK")}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 transition hover:bg-amber-100"
                >
                  <Lock className="h-3 w-3" />
                  <span>Pro</span>
                </button>
              )}
            </div>
            {canEmbedPayNow && invoice.payNowEnabled && (
              <div className="mt-3 space-y-2 border-t border-slate-200 pt-2.5">
                <label htmlFor="paynow-url" className={labelClass}>
                  Payment Link URL
                </label>
                <input
                  id="paynow-url"
                  type="url"
                  placeholder="https://pay.yoco.com/... or https://payf.st/..."
                  value={invoice.payNowUrl}
                  onChange={(e) => updateField("payNowUrl", e.target.value)}
                  className={inputClass}
                />
                <p className="text-[11px] text-slate-500">
                  Want our system to auto-generate PayFast or Yoco links for
                  every invoice?{" "}
                  <a
                    href="https://robqtech.co.za/ticket"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#0284c7] hover:underline"
                  >
                    Request Gateway Setup &rarr;
                  </a>
                </p>
              </div>
            )}
          </div>

          {/* Pro Custom Domain for Branded Invoice & Payment Links */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-slate-800">
                  Custom Domain for Shared Links
                </p>
                <p className="text-[11px] text-slate-500">
                  Send hosted invoices &amp; payment links from your own
                  subdomain (e.g. invoices.yourcompany.co.za)
                </p>
              </div>
              {!canEmbedPayNow && (
                <button
                  type="button"
                  onClick={() => onOpenProModal("SEND_TO_CLIENT")}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 transition hover:bg-amber-100"
                >
                  <Lock className="h-3 w-3" />
                  <span>Pro</span>
                </button>
              )}
            </div>
            {canEmbedPayNow && (
              <div className="mt-3 space-y-2 border-t border-slate-200 pt-2.5">
                <label htmlFor="custom-domain" className={labelClass}>
                  Your Invoice Subdomain
                </label>
                <input
                  id="custom-domain"
                  type="text"
                  placeholder="e.g. invoices.yourcompany.co.za"
                  value={invoice.sender.customDomain ?? ""}
                  onChange={(e) => updateSender("customDomain", e.target.value)}
                  className={inputClass}
                />
                <p className="text-[11px] text-slate-500">
                  <strong className="text-slate-700">
                    Requires Support Setup:
                  </strong>{" "}
                  Custom domain DNS &amp; SSL cannot be activated automatically
                  just by typing your domain. Save your desired subdomain and{" "}
                  <a
                    href="https://robqtech.co.za/ticket"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#0284c7] hover:underline"
                  >
                    contact RobQTech Support &rarr;
                  </a>{" "}
                  to complete setup.
                </p>
              </div>
            )}
          </div>
        </div>
      </AccordionCard>

      {/* SECTION 5: Notes, Terms, Signature & White-Label */}
      <AccordionCard
        title="Notes, Terms & Branding"
        icon={<FileText className="h-4 w-4 text-[#065f46]" />}
        isOpen={openSections.notes}
        onToggle={() => toggleSection("notes")}
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="invoice-notes" className={labelClass}>
              Payment Terms &amp; Notes
            </label>
            <textarea
              id="invoice-notes"
              rows={3}
              value={invoice.notes}
              onChange={(e) => updateField("notes", e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="signature-text" className={labelClass}>
              Digital Signature / Authorization Line
            </label>
            <input
              id="signature-text"
              type="text"
              placeholder="e.g. Authorized by RobQTech Digital"
              value={invoice.signatureText}
              onChange={(e) => updateField("signatureText", e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <div>
              <p className="text-xs font-semibold text-slate-800">
                Remove RobQTech Branding Footer
              </p>
              <p className="text-[11px] text-slate-500">
                Hide &ldquo;Generated with RobQTech Billing&rdquo; on PDFs
              </p>
            </div>
            {canRemoveBranding ? (
              <button
                type="button"
                role="switch"
                aria-checked={invoice.removeBranding}
                onClick={() =>
                  updateField("removeBranding", !invoice.removeBranding)
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  invoice.removeBranding ? "bg-[#065f46]" : "bg-slate-300"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                    invoice.removeBranding ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenProModal("REMOVE_BRANDING")}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 transition hover:bg-amber-100"
              >
                <Lock className="h-3 w-3" />
                <span>Standard / Pro</span>
              </button>
            )}
          </div>
        </div>
      </AccordionCard>

      {/* RobQTech Solutions Funnel Card */}
      {!bannerDismissed && (
        <div className="relative rounded-xl border border-sky-200/80 bg-gradient-to-br from-[#0f172a] via-[#0c4a6e] to-[#0284c7] p-4 text-white shadow-sm">
          <button
            type="button"
            onClick={onDismissBanner}
            aria-label="Dismiss RobQTech Solutions banner"
            className="absolute right-2.5 top-2.5 rounded-md p-1 text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          <p className="pr-6 text-xs font-medium leading-relaxed text-sky-50">
            Need custom software, client portals, or workflow automation for
            your business?
          </p>
          <a
            href="https://robqtech.co.za"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-sky-200 transition hover:text-white"
          >
            <span>Built by RobQTech Solutions</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      )}
    </div>
  );
}

interface AccordionCardProps {
  title: string;
  icon: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

function AccordionCard({
  title,
  icon,
  isOpen,
  onToggle,
  children,
}: AccordionCardProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-slate-50/80"
      >
        <div className="flex items-center gap-2.5">
          {icon}
          <h2 className="text-sm font-bold tracking-tight text-slate-900">
            {title}
          </h2>
        </div>
        {isOpen ? (
          <ChevronUp className="h-4 w-4 text-slate-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-400" />
        )}
      </button>
      {isOpen && (
        <div className="border-t border-slate-100 px-4 py-4">{children}</div>
      )}
    </section>
  );
}
