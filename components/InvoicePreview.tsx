"use client";

import React, { useMemo } from "react";
import { LiveTemplateRenderer } from "@/components/invoice-templates/TemplateRenderer";
import { mapInvoiceToDocumentModel } from "@/components/invoice-templates/types";
import { calculateInvoiceTotals } from "@/lib/invoice-utils";
import { applyEntitlementsToInvoice } from "@/lib/plan-guard";
import { Invoice, UserEntitlements } from "@/types/invoice";

interface InvoicePreviewProps {
  invoice: Invoice;
  entitlements?: UserEntitlements | null;
}

function InvoicePreviewInner({
  invoice: rawInvoice,
  entitlements,
}: InvoicePreviewProps) {
  const model = useMemo(() => {
    const effective =
      entitlements !== undefined
        ? applyEntitlementsToInvoice(rawInvoice, entitlements)
        : rawInvoice;
    const totals = calculateInvoiceTotals(effective);
    return mapInvoiceToDocumentModel(effective, totals);
  }, [rawInvoice, entitlements]);

  return (
    <div className="invoice-preview-wrapper w-full flex justify-center">
      {/* Exact A4 Sheet: 210mm x 297mm (captured 1:1 by lib/pdf-export.ts) */}
      <article
        id="invoice-a4-sheet"
        className="invoice-a4-sheet relative flex w-[210mm] min-h-[297mm] flex-col overflow-hidden bg-white text-slate-900 shadow-[0_12px_40px_-12px_rgba(15,23,42,0.18)] ring-1 ring-slate-200/90 print:shadow-none print:ring-0"
      >
        <LiveTemplateRenderer model={model} />
      </article>
    </div>
  );
}

export const InvoicePreview = React.memo(InvoicePreviewInner);
