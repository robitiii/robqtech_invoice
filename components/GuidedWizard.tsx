"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { Show, SignUpButton } from "@clerk/nextjs";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CloudUpload,
  CreditCard,
  Download,
  ExternalLink,
  ImagePlus,
  Landmark,
  Link2,
  MessageCircle,
  Pencil,
  Plus,
  Send,
  SlidersHorizontal,
  Trash2,
  UserPlus,
} from "lucide-react";
import {
  calculateInvoiceTotals,
  computeDueDate,
  formatCurrency,
  getDocumentHeading,
} from "@/lib/invoice-utils";
import {
  DocumentType,
  DueDatePreset,
  Invoice,
  LineItem,
  ProFeatureKey,
  SavedClient,
  UserEntitlements,
} from "@/types/invoice";

interface GuidedWizardProps {
  invoice: Invoice;
  onChange: (updated: Invoice) => void;
  onSwitchToFullEditor: () => void;
  onDownloadPdf: () => void;
  onShareWhatsApp: () => void;
  onSendToClient: () => void;
  onSaveToCloud: () => void;
  onSaveCurrentClient: () => void;
  onOpenProModal: (feature: ProFeatureKey) => void;
  entitlements: UserEntitlements | null;
  savedClients: SavedClient[];
  sendingClient: boolean;
  savingCloud: boolean;
  sharingWhatsApp: boolean;
}

const STEPS = [
  { id: 1, label: "Client" },
  { id: 2, label: "Items" },
  { id: 3, label: "Terms" },
  { id: 4, label: "Send" },
] as const;

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#0284c7] focus:outline-none focus:ring-2 focus:ring-[#0284c7]/15";

export function GuidedWizard({
  invoice,
  onChange,
  onSwitchToFullEditor,
  onDownloadPdf,
  onSendToClient,
  onSaveToCloud,
  onSaveCurrentClient,
  onOpenProModal,
  entitlements,
  savedClients,
  onShareWhatsApp,
  sendingClient,
  savingCloud,
  sharingWhatsApp,
}: GuidedWizardProps) {
  const [step, setStep] = useState<number>(1);
  const [showBusinessSetup, setShowBusinessSetup] = useState<boolean>(
    () => !invoice.sender.name.trim()
  );
  const [isEditingBusiness, setIsEditingBusiness] = useState<boolean>(
    () => !invoice.sender.name.trim()
  );
  const userToggledBusinessRef = useRef(false);

  useEffect(() => {
    if (!userToggledBusinessRef.current && invoice.sender.name.trim()) {
      setShowBusinessSetup(false);
      setIsEditingBusiness(false);
    }
  }, [invoice.sender.name]);
  const [businessSavedFlash, setBusinessSavedFlash] = useState(false);
  const [copiedIntake, setCopiedIntake] = useState(false);

  const totals = calculateInvoiceTotals(invoice);
  const heading = getDocumentHeading(invoice.documentType, invoice.vatRegistered);
  const isSignedIn = Boolean(entitlements?.authenticated);
  const canUseClientDirectory = Boolean(entitlements?.canUseClientDirectory);

  function handleWizardLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert("Please choose a logo image under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange({
          ...invoice,
          sender: { ...invoice.sender, logoDataUrl: reader.result },
        });
      }
    };
    reader.readAsDataURL(file);
  }

  function handleCopyIntakeLink() {
    if (!isSignedIn || !entitlements?.userId) {
      onOpenProModal("CLIENT_DIRECTORY");
      return;
    }
    const url = `${window.location.origin}/intake/${entitlements.userId}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedIntake(true);
      setTimeout(() => setCopiedIntake(false), 2500);
    });
  }

  function addItem() {
    const next: LineItem = {
      id: `item-${Date.now()}`,
      description: "",
      quantity: 1,
      unitRate: 0,
      taxable: true,
    };
    onChange({ ...invoice, items: [...invoice.items, next] });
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

  return (
    <div className="flex flex-col gap-4 pb-24">
      {/* Compact Sender Chip + Mode Switch */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <Building2 className="h-4 w-4 text-[#0284c7]" />
            <span>
              From:{" "}
              <strong className="text-slate-900">
                {invoice.sender.name || "Your Business"}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                userToggledBusinessRef.current = true;
                setShowBusinessSetup((v) => {
                  const next = !v;
                  if (next && invoice.sender.name.trim()) {
                    setIsEditingBusiness(false);
                  }
                  return next;
                });
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-[#0369a1] transition hover:bg-sky-100"
            >
              <Pencil className="h-3 w-3" />
              <span>{showBusinessSetup ? "Close" : "My Business & Bank"}</span>
            </button>
            <button
              type="button"
              onClick={onSwitchToFullEditor}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>Full Editor</span>
            </button>
          </div>
        </div>

        {/* Collapsible Set-Once Business & Banking Details */}
        {showBusinessSetup && !isEditingBusiness && (
          <div className="space-y-2.5 border-t border-slate-100 bg-slate-50/60 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-slate-900">
                  Business &amp; Banking
                </p>
                <span className="text-[10px] font-semibold text-emerald-700">
                  {isSignedIn ? "Synced" : "Local only"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingBusiness(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-100"
              >
                <Pencil className="h-3 w-3 text-[#0284c7]" />
                <span>Edit Details</span>
              </button>
            </div>

            <div className="grid gap-2.5 rounded-lg border border-slate-200/80 bg-white p-2.5 sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                {entitlements?.plan === "PRO" && invoice.sender.logoDataUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={invoice.sender.logoDataUrl}
                    alt="Business logo"
                    className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-0.5"
                  />
                )}
                <div className="min-w-0 space-y-0.5 text-[11px] text-slate-600">
                  <p className="truncate text-xs font-bold text-slate-900">
                    {invoice.sender.name || "Your Business"}
                  </p>
                  {invoice.sender.email && (
                    <p className="truncate">{invoice.sender.email}</p>
                  )}
                  {invoice.sender.phone && (
                    <p className="truncate">{invoice.sender.phone}</p>
                  )}
                  {invoice.sender.address && (
                    <p className="line-clamp-2 text-slate-500">
                      {invoice.sender.address}
                    </p>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-3">
                <p className="mb-0.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  <Landmark className="h-3 w-3 text-[#065f46]" />
                  <span>EFT &amp; PayShap</span>
                </p>
                {invoice.sender.bankName ||
                invoice.sender.accountNumber ||
                invoice.sender.payShapId ? (
                  <div className="space-y-0.5 text-[11px] text-slate-700">
                    {(invoice.sender.bankName || invoice.sender.accountHolder) && (
                      <p className="truncate font-medium">
                        {[invoice.sender.bankName, invoice.sender.accountHolder]
                          .filter(Boolean)
                          .join(" • ")}
                      </p>
                    )}
                    {(invoice.sender.accountNumber || invoice.sender.branchCode) && (
                      <p className="truncate font-mono text-[11px] text-slate-600">
                        {[
                          invoice.sender.accountNumber &&
                            `Acc: ${invoice.sender.accountNumber}`,
                          invoice.sender.branchCode &&
                            `Branch: ${invoice.sender.branchCode}`,
                        ]
                          .filter(Boolean)
                          .join(" • ")}
                      </p>
                    )}
                    {invoice.sender.payShapId && (
                      <p className="truncate font-mono text-[11px] text-[#0369a1]">
                        PayShap: {invoice.sender.payShapId}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">
                    No banking details added yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {showBusinessSetup && isEditingBusiness && (
          <div
            onFocusCapture={() => {
              userToggledBusinessRef.current = true;
            }}
            className="space-y-2.5 border-t border-slate-100 bg-slate-50/60 p-3"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-900">
                Your Business &amp; Banking Details (Set Once)
              </p>
              <span className="text-[10px] font-semibold text-emerald-700">
                {isSignedIn ? "Synced to your account" : "Local browser only"}
              </span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                  Business Name
                </label>
                <input
                  type="text"
                  placeholder="Your Company (Pty) Ltd"
                  value={invoice.sender.name}
                  onChange={(e) =>
                    onChange({
                      ...invoice,
                      sender: { ...invoice.sender, name: e.target.value },
                    })
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                  Business Email
                </label>
                <input
                  type="email"
                  placeholder="accounts@company.co.za"
                  value={invoice.sender.email}
                  onChange={(e) =>
                    onChange({
                      ...invoice,
                      sender: { ...invoice.sender, email: e.target.value },
                    })
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                  Phone
                </label>
                <input
                  type="tel"
                  placeholder="+27 21 555 0148"
                  value={invoice.sender.phone}
                  onChange={(e) =>
                    onChange({
                      ...invoice,
                      sender: { ...invoice.sender, phone: e.target.value },
                    })
                  }
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                  Physical Address
                </label>
                <input
                  type="text"
                  placeholder="Street, Suburb, City, Postal Code"
                  value={invoice.sender.address}
                  onChange={(e) =>
                    onChange({
                      ...invoice,
                      sender: { ...invoice.sender, address: e.target.value },
                    })
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-2.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <ImagePlus className="h-3.5 w-3.5 text-[#0284c7]" />
                  <span>Business Logo</span>
                  <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#0369a1] ring-1 ring-sky-200">
                    Pro
                  </span>
                </div>
                {entitlements?.plan === "PRO" && invoice.sender.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...invoice,
                        sender: { ...invoice.sender, logoDataUrl: null },
                      })
                    }
                    className="text-[11px] font-semibold text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
              {entitlements?.plan === "PRO" ? (
                <div className="flex items-center gap-3">
                  {invoice.sender.logoDataUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={invoice.sender.logoDataUrl}
                      alt="Business logo"
                      className="h-12 w-12 rounded-xl border border-slate-200 bg-white object-contain p-1"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white text-slate-400">
                      <ImagePlus className="h-4 w-4" />
                    </div>
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                    <ImagePlus className="h-3.5 w-3.5 text-[#0284c7]" />
                    <span>
                      {invoice.sender.logoDataUrl
                        ? "Change Logo"
                        : "Upload Logo"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleWizardLogoChange}
                      className="hidden"
                    />
                  </label>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenProModal("UPGRADE_CTA")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-2 text-xs font-semibold text-[#0369a1] transition hover:bg-sky-100"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>Upload Custom Business Logo (Pro)</span>
                </button>
              )}
            </div>

            <div className="border-t border-slate-200 pt-2.5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <Landmark className="h-3.5 w-3.5 text-[#065f46]" />
                <span>EFT Banking &amp; PayShap</span>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Bank Name (e.g. FNB, Capitec)"
                  value={invoice.sender.bankName}
                  onChange={(e) =>
                    onChange({
                      ...invoice,
                      sender: { ...invoice.sender, bankName: e.target.value },
                    })
                  }
                  className={inputClass}
                />
                <input
                  type="text"
                  placeholder="Account Holder"
                  value={invoice.sender.accountHolder}
                  onChange={(e) =>
                    onChange({
                      ...invoice,
                      sender: {
                        ...invoice.sender,
                        accountHolder: e.target.value,
                      },
                    })
                  }
                  className={inputClass}
                />
                <input
                  type="text"
                  placeholder="Account Number"
                  value={invoice.sender.accountNumber}
                  onChange={(e) =>
                    onChange({
                      ...invoice,
                      sender: {
                        ...invoice.sender,
                        accountNumber: e.target.value,
                      },
                    })
                  }
                  className={`${inputClass} font-mono`}
                />
                <input
                  type="text"
                  placeholder="Branch Code"
                  value={invoice.sender.branchCode}
                  onChange={(e) =>
                    onChange({
                      ...invoice,
                      sender: { ...invoice.sender, branchCode: e.target.value },
                    })
                  }
                  className={`${inputClass} font-mono`}
                />
                <div className="sm:col-span-2">
                  <input
                    type="text"
                    placeholder="PayShap ID (optional, e.g. 0825550148@fnb)"
                    value={invoice.sender.payShapId}
                    onChange={(e) =>
                      onChange({
                        ...invoice,
                        sender: { ...invoice.sender, payShapId: e.target.value },
                      })
                    }
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              {businessSavedFlash ? (
                <span className="text-xs font-semibold text-emerald-700">
                  Saved! You won&apos;t need to re-enter this.
                </span>
              ) : (
                <span className="text-[11px] text-slate-500">
                  Auto-fills every new invoice
                </span>
              )}
              <div className="flex items-center gap-2">
                {invoice.sender.name.trim() && (
                  <button
                    type="button"
                    onClick={() => setIsEditingBusiness(false)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setBusinessSavedFlash(true);
                    setTimeout(() => {
                      setBusinessSavedFlash(false);
                      setIsEditingBusiness(false);
                      setShowBusinessSetup(false);
                    }, 600);
                  }}
                  className="rounded-lg bg-[#065f46] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#047857]"
                >
                  Save &amp; Done
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Guest Data-Loss Warning Banner */}
      <Suspense fallback={null}>
        <Show when="signed-out">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                <strong>Don&apos;t lose your setup:</strong> Sign up free to
                save your business &amp; banking details permanently—otherwise
                everything is lost if you clear browser data or switch devices.
              </span>
            </div>
            <SignUpButton mode="modal">
              <button
                type="button"
                className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-amber-700"
              >
                Sign Up Free
              </button>
            </SignUpButton>
          </div>
        </Show>
      </Suspense>

      {/* Stepper Header */}
      <nav aria-label="Invoice steps" className="grid grid-cols-4 gap-1.5">
        {STEPS.map((s) => {
          const active = step === s.id;
          const completed = step > s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition ${
                active
                  ? "border-[#0284c7] bg-sky-50 text-[#0369a1]"
                  : completed
                    ? "border-emerald-200 bg-emerald-50/70 text-[#065f46]"
                    : "border-slate-200 bg-white text-slate-500"
              }`}
            >
              <span>{s.id}.</span>
              <span>{s.label}</span>
            </button>
          );
        })}
      </nav>

      {/* STEP 1: Who is this invoice for? */}
      {step === 1 && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">
              Who is this {heading.toLowerCase()} for?
            </h2>
            <button
              type="button"
              onClick={handleCopyIntakeLink}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
              title="Send this link to a client on WhatsApp so they fill in their own details"
            >
              {copiedIntake ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3 w-3 text-[#0284c7]" />
                  <span>Ask Client to Fill</span>
                </>
              )}
            </button>
          </div>

          {canUseClientDirectory && savedClients.length > 0 && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Pick Saved Client
              </label>
              <select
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
                <option value="">Choose from Client Directory...</option>
                {savedClients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Client / Business Name
            </label>
            <input
              type="text"
              placeholder="e.g. Karoo Roasters Collective"
              value={invoice.client.name}
              onChange={(e) =>
                onChange({
                  ...invoice,
                  client: { ...invoice.client, name: e.target.value },
                })
              }
              className={inputClass}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Client Email
              </label>
              <input
                type="email"
                placeholder="billing@client.co.za"
                value={invoice.client.email}
                onChange={(e) =>
                  onChange({
                    ...invoice,
                    client: { ...invoice.client, email: e.target.value },
                  })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                WhatsApp / Phone
              </label>
              <input
                type="tel"
                placeholder="082 555 0192"
                value={invoice.client.phone}
                onChange={(e) =>
                  onChange({
                    ...invoice,
                    client: { ...invoice.client, phone: e.target.value },
                  })
                }
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Physical Address (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Street, Suburb, City"
              value={invoice.client.address}
              onChange={(e) =>
                onChange({
                  ...invoice,
                  client: { ...invoice.client, address: e.target.value },
                })
              }
              className={inputClass}
            />
          </div>

          <button
            type="button"
            onClick={() =>
              canUseClientDirectory
                ? onSaveCurrentClient()
                : onOpenProModal("CLIENT_DIRECTORY")
            }
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0369a1] hover:underline"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Save client to directory for next time</span>
          </button>
        </section>
      )}

      {/* STEP 2: What are you billing for? */}
      {step === 2 && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            What are you billing for?
          </h2>

          <div className="space-y-2.5">
            {invoice.items.map((item) => {
              const lineTotal =
                (Number(item.quantity) || 0) * (Number(item.unitRate) || 0);
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5"
                >
                  <input
                    type="text"
                    placeholder="Service or product description"
                    value={item.description}
                    onChange={(e) =>
                      updateItem(item.id, { description: e.target.value })
                    }
                    className={inputClass}
                  />
                  <div className="grid grid-cols-12 items-center gap-2">
                    <div className="col-span-3">
                      <label className="mb-0.5 block text-[10px] font-semibold uppercase text-slate-500">
                        Qty
                      </label>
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
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                    <div className="col-span-5">
                      <label className="mb-0.5 block text-[10px] font-semibold uppercase text-slate-500">
                        Rate ({invoice.currency})
                      </label>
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
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                    <div className="col-span-3 text-right">
                      <span className="block text-[10px] font-semibold uppercase text-slate-500">
                        Total
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-900">
                        {formatCurrency(lineTotal, invoice.currency)}
                      </span>
                    </div>
                    <div className="col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        disabled={invoice.items.length <= 1}
                        aria-label="Remove item"
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={addItem}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 py-3 text-xs font-bold text-slate-700 transition hover:border-[#0284c7] hover:bg-sky-50/40 hover:text-[#0369a1]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Another Item</span>
          </button>
        </section>
      )}

      {/* STEP 3: Terms & SARS VAT */}
      {step === 3 && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Payment Terms &amp; VAT
          </h2>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">
              Document Type
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "INVOICE", label: "Invoice" },
                  { id: "TAX_INVOICE", label: "Tax Invoice" },
                  { id: "QUOTE", label: "Quote" },
                ] as { id: DocumentType; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    let nextNumber = invoice.documentNumber;
                    if (t.id === "QUOTE" && nextNumber.startsWith("INV-")) {
                      nextNumber = nextNumber.replace(/^INV-/, "QTE-");
                    } else if (
                      t.id !== "QUOTE" &&
                      (nextNumber.startsWith("QTE-") ||
                        nextNumber.startsWith("QT-"))
                    ) {
                      nextNumber = nextNumber.replace(/^(QTE|QT)-/, "INV-");
                    }
                    onChange({
                      ...invoice,
                      documentType: t.id,
                      documentNumber: nextNumber,
                      vatRegistered:
                        t.id === "TAX_INVOICE"
                          ? true
                          : t.id === "INVOICE"
                            ? false
                            : invoice.vatRegistered,
                    });
                  }}
                  className={`rounded-xl border py-2 text-xs font-semibold transition ${
                    invoice.documentType === t.id
                      ? "border-[#0284c7] bg-sky-50 text-[#0369a1]"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">
              When is payment due?
            </span>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {(
                [
                  { id: "ON_RECEIPT", label: "Due Now" },
                  { id: "NET_7", label: "Net 7 Days" },
                  { id: "NET_14", label: "Net 14 Days" },
                  { id: "NET_30", label: "Net 30 Days" },
                ] as { id: DueDatePreset; label: string }[]
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...invoice,
                      dueDatePreset: p.id,
                      dueDate: computeDueDate(invoice.issueDate, p.id),
                    })
                  }
                  className={`rounded-xl border py-2 text-xs font-semibold transition ${
                    invoice.dueDatePreset === p.id
                      ? "border-[#065f46] bg-emerald-50 text-[#065f46]"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* 15% SARS VAT Toggle */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Add 15% SARS VAT
                </p>
                <p className="text-[11px] text-slate-500">
                  Turn on only if your business is VAT registered
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={invoice.vatRegistered}
                onClick={() =>
                  onChange({
                    ...invoice,
                    vatRegistered: !invoice.vatRegistered,
                    documentType:
                      invoice.documentType === "QUOTE"
                        ? "QUOTE"
                        : !invoice.vatRegistered
                          ? "TAX_INVOICE"
                          : "INVOICE",
                  })
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  invoice.vatRegistered ? "bg-[#065f46]" : "bg-slate-300"
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                    invoice.vatRegistered ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {invoice.vatRegistered && (
              <div className="mt-3">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Your 10-Digit VAT Number
                </label>
                <input
                  type="text"
                  maxLength={10}
                  placeholder="4123456789"
                  value={invoice.sender.vatNumber}
                  onChange={(e) =>
                    onChange({
                      ...invoice,
                      sender: { ...invoice.sender, vatNumber: e.target.value },
                    })
                  }
                  className={`${inputClass} font-mono`}
                />
              </div>
            )}

            {totals.requiresFullTaxInvoiceDetails && (
              <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>
                  Over R5,000: SARS requires the client&apos;s physical address
                  and VAT number (if registered).
                </span>
              </div>
            )}
          </div>

          {/* Optional Online Payment Link (PayFast / Yoco) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <CreditCard className="h-3.5 w-3.5 text-[#0284c7]" />
                  <p className="text-xs font-bold text-slate-900">
                    Online Payment Link (PayFast / Yoco)
                  </p>
                  <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#0369a1] ring-1 ring-sky-200">
                    Pro
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Optional: embed a Pay Now button on your hosted invoice
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={
                  Boolean(entitlements?.canEmbedPayNow) && invoice.payNowEnabled
                }
                onClick={() => {
                  if (!entitlements?.canEmbedPayNow) {
                    onOpenProModal("PAY_NOW_LINK");
                    return;
                  }
                  onChange({
                    ...invoice,
                    payNowEnabled: !invoice.payNowEnabled,
                  });
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  entitlements?.canEmbedPayNow && invoice.payNowEnabled
                    ? "bg-[#065f46]"
                    : "bg-slate-300"
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                    entitlements?.canEmbedPayNow && invoice.payNowEnabled
                      ? "translate-x-5"
                      : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {entitlements?.canEmbedPayNow && invoice.payNowEnabled && (
              <div className="mt-3 space-y-2 border-t border-slate-200 pt-2.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Your Yoco or PayFast Payment Link
                </label>
                <input
                  type="url"
                  placeholder="https://pay.yoco.com/... or https://payf.st/..."
                  value={invoice.payNowUrl}
                  onChange={(e) =>
                    onChange({ ...invoice, payNowUrl: e.target.value })
                  }
                  className={inputClass}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>
                    Want automatic links generated per invoice via Yoco/PayFast?
                  </span>
                  <a
                    href="https://robqtech.co.za/ticket"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#0284c7] hover:underline"
                  >
                    <span>Request Integration</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Deposit Already Paid ({invoice.currency})
            </label>
            <input
              type="number"
              min={0}
              step="any"
              value={invoice.amountPaid}
              onChange={(e) =>
                onChange({
                  ...invoice,
                  amountPaid: parseFloat(e.target.value) || 0,
                })
              }
              className={`${inputClass} font-mono`}
            />
          </div>
        </section>
      )}

      {/* STEP 4: Review & Send */}
      {step === 4 && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Ready to Send #{invoice.documentNumber}
          </h2>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Client</span>
              <span className="font-bold text-slate-900">
                {invoice.client.name || "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Line Items</span>
              <span className="font-semibold text-slate-800">
                {invoice.items.length}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm">
              <span className="font-bold text-slate-900">Balance Due</span>
              <span className="font-mono font-extrabold text-[#065f46]">
                {formatCurrency(totals.balanceDue, invoice.currency)}
              </span>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={onShareWhatsApp}
              disabled={sharingWhatsApp}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#16a34a] px-4 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#15803d] disabled:opacity-60"
            >
              <MessageCircle className="h-4 w-4" />
              <span>
                {sharingWhatsApp ? "Exporting PDF..." : "Send via WhatsApp"}
              </span>
            </button>

            <button
              type="button"
              onClick={onSendToClient}
              disabled={sendingClient}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0284c7] px-4 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#0369a1] disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              <span>{sendingClient ? "Sending..." : "Email & Pay Link"}</span>
            </button>

            <button
              type="button"
              onClick={onDownloadPdf}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0f172a] px-4 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Download className="h-4 w-4" />
              <span>Download A4 PDF</span>
            </button>

            <button
              type="button"
              onClick={onSaveToCloud}
              disabled={savingCloud}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-800 transition hover:bg-slate-50 disabled:opacity-60"
            >
              <CloudUpload className="h-4 w-4 text-[#0284c7]" />
              <span>{savingCloud ? "Saving..." : "Save to Cloud"}</span>
            </button>
          </div>
        </section>
      )}

      {/* Sticky Bottom Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:static lg:rounded-2xl lg:border lg:shadow-xs">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Balance Due
            </span>
            <span className="font-mono text-base font-extrabold text-[#065f46]">
              {formatCurrency(totals.balanceDue, invoice.currency)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            )}
            {step < 4 && (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(4, s + 1))}
                className="inline-flex items-center gap-1 rounded-xl bg-[#0f172a] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0284c7]"
              >
                <span>Next</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
