"use client";

import React, { useEffect, useState } from "react";
import { Edit3, Eye } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { InvoiceEditor } from "@/components/InvoiceEditor";
import { InvoicePreview } from "@/components/InvoicePreview";
import { ProModal } from "@/components/ProModal";
import {
  createBlankInvoice,
  createDefaultInvoice,
  getDocumentHeading,
  todayISO,
} from "@/lib/invoice-utils";
import {
  dismissBanner,
  isBannerDismissed,
  localStorageAdapter,
} from "@/lib/storage";
import { Invoice, ProFeatureKey } from "@/types/invoice";

export default function HomePage() {
  const [invoice, setInvoice] = useState<Invoice>(() => createDefaultInvoice());
  const [hydrated, setHydrated] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");
  const [proModalFeature, setProModalFeature] =
    useState<ProFeatureKey | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  // Load persisted draft on mount
  useEffect(() => {
    let active = true;
    async function init() {
      const saved = await localStorageAdapter.loadDraft();
      if (!active) return;
      setInvoice(saved);
      setBannerDismissed(isBannerDismissed());
      setHydrated(true);
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  // Auto-save draft whenever invoice changes after hydration
  useEffect(() => {
    if (!hydrated) return;
    localStorageAdapter.saveDraft(invoice).then(() => {
      setLastSavedAt(new Date().toISOString());
    });
  }, [invoice, hydrated]);

  function handlePrintOrDownload() {
    const prevTitle = document.title;
    const heading = getDocumentHeading(
      invoice.documentType,
      invoice.vatRegistered
    );
    const clientPart = invoice.client.name
      ? ` - ${invoice.client.name}`
      : "";
    document.title = `${heading} ${invoice.documentNumber || "INV-001"}${clientPart}`;
    window.print();
    // Restore title after print dialog closes
    setTimeout(() => {
      document.title = prevTitle;
    }, 500);
  }

  function handleClearSample() {
    setInvoice(createBlankInvoice());
  }

  function handleRestoreSample() {
    setInvoice(createDefaultInvoice(todayISO()));
  }

  function handleDismissBanner() {
    dismissBanner();
    setBannerDismissed(true);
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar
        onDownloadPdf={handlePrintOrDownload}
        onPrint={handlePrintOrDownload}
        onOpenProModal={(feature) => setProModalFeature(feature)}
        lastSavedAt={lastSavedAt}
      />

      {/* Mobile Tabbed Toggle */}
      <div className="no-print sticky top-16 z-20 border-b border-slate-200 bg-white px-4 py-2 lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setMobileTab("edit")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              mobileTab === "edit"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600"
            }`}
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Edit Invoice</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("preview")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              mobileTab === "preview"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Live A4 Preview</span>
          </button>
        </div>
      </div>

      {/* Main Split-Screen Workspace */}
      <main className="mx-auto w-full max-w-[1600px] flex-1 lg:grid lg:grid-cols-12 print:block print:max-w-none">
        {/* Left Panel: Editor */}
        <div
          className={`no-print border-r border-slate-200 bg-slate-50/70 px-4 py-5 sm:px-6 lg:col-span-5 xl:col-span-5 ${
            mobileTab === "edit" ? "block" : "hidden lg:block"
          }`}
        >
          <InvoiceEditor
            invoice={invoice}
            onChange={setInvoice}
            onClearSample={handleClearSample}
            onRestoreSample={handleRestoreSample}
            onOpenProModal={(feature) => setProModalFeature(feature)}
            bannerDismissed={bannerDismissed}
            onDismissBanner={handleDismissBanner}
          />
        </div>

        {/* Right Panel: Live A4 Preview */}
        <div
          className={`print-only-container preview-stage-bg px-4 py-6 sm:px-6 lg:col-span-7 xl:col-span-7 ${
            mobileTab === "preview" ? "block" : "hidden lg:block"
          }`}
        >
          <div className="lg:sticky lg:top-20">
            <div className="no-print mb-3 flex items-center justify-between px-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Live A4 Print / PDF Preview (210mm &times; 297mm)
              </span>
              <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200">
                {invoice.vatRegistered
                  ? "SARS 15% VAT Active"
                  : "Non-VAT Mode"}
              </span>
            </div>
            <InvoicePreview invoice={invoice} />
          </div>
        </div>
      </main>

      <ProModal
        isOpen={proModalFeature !== null}
        featureKey={proModalFeature}
        onClose={() => setProModalFeature(null)}
      />
    </div>
  );
}
