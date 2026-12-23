"use client";

import React, { useMemo } from "react";
import {
  calculateInvoiceTotals,
  formatCurrency,
  formatDisplayDate,
  getDocumentHeading,
} from "@/lib/invoice-utils";
import { applyEntitlementsToInvoice } from "@/lib/plan-guard";
import { DocumentStatus, Invoice, UserEntitlements } from "@/types/invoice";

interface InvoicePreviewProps {
  invoice: Invoice;
  entitlements?: UserEntitlements | null;
}

const STATUS_STYLES: Record<
  DocumentStatus,
  { bg: string; text: string; ring: string }
> = {
  DRAFT: {
    bg: "bg-slate-100",
    text: "text-slate-700",
    ring: "ring-slate-300",
  },
  SENT: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    ring: "ring-blue-200",
  },
  PAID: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    ring: "ring-emerald-200",
  },
  OVERDUE: {
    bg: "bg-rose-50",
    text: "text-rose-700",
    ring: "ring-rose-200",
  },
};

function InvoicePreviewInner({
  invoice: rawInvoice,
  entitlements,
}: InvoicePreviewProps) {
  const invoice = useMemo(
    () =>
      entitlements !== undefined
        ? applyEntitlementsToInvoice(rawInvoice, entitlements)
        : rawInvoice,
    [rawInvoice, entitlements]
  );
  const totals = useMemo(() => calculateInvoiceTotals(invoice), [invoice]);
  const heading = getDocumentHeading(invoice.documentType, invoice.vatRegistered);
  const statusStyle = STATUS_STYLES[invoice.status];
  const accent = invoice.accentColor || "#065f46";

  return (
    <div className="invoice-preview-wrapper w-full flex justify-center">
      {/* Exact A4 Sheet: 210mm x 297mm */}
      <article
        id="invoice-a4-sheet"
        className="invoice-a4-sheet relative flex w-[210mm] min-h-[297mm] flex-col justify-between overflow-hidden bg-white text-slate-900 shadow-[0_12px_40px_-12px_rgba(15,23,42,0.18)] ring-1 ring-slate-200/90 print:shadow-none print:ring-0"
        style={{ padding: "16mm 16mm 14mm 16mm" }}
      >
        {/* Top Accent Bar */}
        <div
          className="absolute inset-x-0 top-0 z-10 h-2 print:h-2"
          style={{ backgroundColor: accent }}
        />

        {/* Free-Tier Centered Diagonal Watermark (underneath all text) */}
        {!invoice.removeBranding && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden select-none"
          >
            <div className="flex -rotate-30 flex-col items-center justify-center gap-3 opacity-[0.07]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/robqtech-logo.jpg"
                alt=""
                className="h-36 w-36 object-contain grayscale"
              />
              <span className="whitespace-nowrap text-3xl font-light uppercase tracking-[0.24em] text-slate-900">
                RobQTech Invoicing
              </span>
            </div>
          </div>
        )}

        <div className="relative z-10">
          {/* Header Row */}
          <header className="flex items-start justify-between gap-6 border-b border-slate-200 pb-6 pt-1">
            <div className="flex items-start gap-4">
              {invoice.sender.logoDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={invoice.sender.logoDataUrl}
                  alt={invoice.sender.name || "Business logo"}
                  className="h-14 w-auto max-w-[140px] object-contain"
                />
              )}
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900">
                  {invoice.sender.name || "Your Business Name"}
                </h2>
                <div className="mt-1 space-y-0.5 text-[11px] leading-relaxed text-slate-600">
                  {invoice.sender.address && (
                    <p className="max-w-[260px] whitespace-pre-line">
                      {invoice.sender.address}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-x-3">
                    {invoice.sender.email && <span>{invoice.sender.email}</span>}
                    {invoice.sender.phone && <span>{invoice.sender.phone}</span>}
                  </div>
                  {invoice.vatRegistered && invoice.sender.vatNumber && (
                    <p className="font-semibold text-slate-800">
                      VAT Reg No: {invoice.sender.vatNumber}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="text-right">
              <div className="flex items-center justify-end gap-2">
                <span
                  className={`inline-flex items-center rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ring-1 ${statusStyle.bg} ${statusStyle.text} ${statusStyle.ring}`}
                >
                  {invoice.status}
                </span>
              </div>
              <h1
                className="mt-1.5 text-2xl font-extrabold tracking-tight"
                style={{ color: accent }}
              >
                {heading}
              </h1>
              <p className="mt-0.5 font-mono text-xs font-semibold text-slate-700">
                #{invoice.documentNumber || "INV-001"}
              </p>
            </div>
          </header>

          {/* Bill To + Metadata Grid */}
          <section className="mt-6 grid grid-cols-12 gap-6">
            <div className="col-span-7">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Bill To
              </p>
              <h3 className="mt-1 text-sm font-bold text-slate-900">
                {invoice.client.name || "Client Name"}
              </h3>
              <div className="mt-1 space-y-0.5 text-[11px] leading-relaxed text-slate-600">
                {invoice.client.address && (
                  <p className="max-w-[280px] whitespace-pre-line">
                    {invoice.client.address}
                  </p>
                )}
                {invoice.client.email && <p>{invoice.client.email}</p>}
                {invoice.client.phone && <p>{invoice.client.phone}</p>}
                {invoice.vatRegistered && invoice.client.vatNumber && (
                  <p className="font-medium text-slate-800">
                    Client VAT No: {invoice.client.vatNumber}
                  </p>
                )}
              </div>
            </div>

            <div className="col-span-5">
              <dl className="grid grid-cols-2 gap-y-1.5 text-[11px]">
                <dt className="font-medium text-slate-500">Issue Date</dt>
                <dd className="text-right font-semibold text-slate-900">
                  {formatDisplayDate(invoice.issueDate)}
                </dd>

                <dt className="font-medium text-slate-500">
                  {invoice.documentType === "QUOTE" ? "Valid Until" : "Due Date"}
                </dt>
                <dd className="text-right font-semibold text-slate-900">
                  {formatDisplayDate(invoice.dueDate)}
                </dd>

                {invoice.poNumber && (
                  <>
                    <dt className="font-medium text-slate-500">PO / Ref #</dt>
                    <dd className="text-right font-mono font-medium text-slate-800">
                      {invoice.poNumber}
                    </dd>
                  </>
                )}

                <dt className="font-medium text-slate-500">Currency</dt>
                <dd className="text-right font-semibold text-slate-800">
                  {invoice.currency}
                </dd>
              </dl>
            </div>
          </section>

          {/* Line Items Table */}
          <section className="mt-7">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr
                  className="border-b-2 text-[10px] font-bold uppercase tracking-wider text-slate-500"
                  style={{ borderColor: accent }}
                >
                  <th className="pb-2.5 pr-3">Description</th>
                  <th className="w-16 pb-2.5 text-right">Qty</th>
                  <th className="w-28 pb-2.5 text-right">Unit Rate</th>
                  <th className="w-32 pb-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {invoice.items.map((item) => {
                  const lineTotal =
                    (Number(item.quantity) || 0) * (Number(item.unitRate) || 0);
                  return (
                    <tr key={item.id} className="align-top">
                      <td className="py-3 pr-3 text-slate-800">
                        <span className="font-medium">
                          {item.description || "Line item description"}
                        </span>
                        {invoice.vatRegistered && !item.taxable && (
                          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-slate-500">
                            Zero-rated
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-right font-mono text-slate-700">
                        {item.quantity}
                      </td>
                      <td className="py-3 text-right font-mono text-slate-700">
                        {formatCurrency(item.unitRate, invoice.currency)}
                      </td>
                      <td className="py-3 text-right font-mono font-semibold text-slate-900">
                        {formatCurrency(lineTotal, invoice.currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          {/* Totals & Payment Block */}
          <section className="mt-7 grid grid-cols-12 gap-6">
            {/* Left: EFT Banking & PayShap */}
            <div className="col-span-7 space-y-4">
              {invoice.sender.showEftDetails &&
                (invoice.sender.bankName ||
                  invoice.sender.accountNumber ||
                  invoice.sender.payShapId) && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                    <p
                      className="text-[10px] font-bold uppercase tracking-wider"
                      style={{ color: accent }}
                    >
                      South African EFT &amp; Instant Payment
                    </p>
                    <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
                      {invoice.sender.bankName && (
                        <>
                          <dt className="text-slate-500">Bank</dt>
                          <dd className="font-semibold text-slate-800">
                            {invoice.sender.bankName}
                          </dd>
                        </>
                      )}
                      {invoice.sender.accountHolder && (
                        <>
                          <dt className="text-slate-500">Account Holder</dt>
                          <dd className="font-medium text-slate-800">
                            {invoice.sender.accountHolder}
                          </dd>
                        </>
                      )}
                      {invoice.sender.accountNumber && (
                        <>
                          <dt className="text-slate-500">Account Number</dt>
                          <dd className="font-mono font-semibold text-slate-900">
                            {invoice.sender.accountNumber}
                          </dd>
                        </>
                      )}
                      {invoice.sender.branchCode && (
                        <>
                          <dt className="text-slate-500">Branch Code</dt>
                          <dd className="font-mono text-slate-800">
                            {invoice.sender.branchCode}
                          </dd>
                        </>
                      )}
                      {invoice.sender.payShapId && (
                        <>
                          <dt className="text-slate-500">PayShap ID</dt>
                          <dd className="font-mono font-semibold text-[#065f46]">
                            {invoice.sender.payShapId}
                          </dd>
                        </>
                      )}
                      <dt className="text-slate-500">Reference</dt>
                      <dd className="font-mono font-semibold text-slate-900">
                        {invoice.documentNumber || "INV-001"}
                      </dd>
                    </dl>
                  </div>
                )}
            </div>

            {/* Right: Totals */}
            <div className="col-span-5">
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <dt>Subtotal</dt>
                  <dd className="font-mono font-medium text-slate-900">
                    {formatCurrency(totals.subtotal, invoice.currency)}
                  </dd>
                </div>

                {totals.discountAmount > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <dt>
                      Discount
                      {invoice.discountType === "PERCENTAGE"
                        ? ` (${invoice.discountValue}%)`
                        : ""}
                    </dt>
                    <dd className="font-mono font-medium text-rose-600">
                      -{formatCurrency(totals.discountAmount, invoice.currency)}
                    </dd>
                  </div>
                )}

                {invoice.vatRegistered && (
                  <div className="flex justify-between text-slate-600">
                    <dt>VAT (15% SARS)</dt>
                    <dd className="font-mono font-medium text-slate-900">
                      {formatCurrency(totals.vatAmount, invoice.currency)}
                    </dd>
                  </div>
                )}

                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                  <dt>Total</dt>
                  <dd className="font-mono">
                    {formatCurrency(totals.total, invoice.currency)}
                  </dd>
                </div>

                {invoice.amountPaid > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <dt>Deposit / Paid</dt>
                    <dd className="font-mono font-medium text-emerald-700">
                      -{formatCurrency(invoice.amountPaid, invoice.currency)}
                    </dd>
                  </div>
                )}

                <div
                  className="mt-2 flex items-center justify-between rounded-lg px-3 py-2.5 text-white"
                  style={{ backgroundColor: accent }}
                >
                  <dt className="text-xs font-bold uppercase tracking-wider">
                    Balance Due
                  </dt>
                  <dd className="font-mono text-base font-extrabold">
                    {formatCurrency(totals.balanceDue, invoice.currency)}
                  </dd>
                </div>
              </dl>
            </div>
          </section>
        </div>

        {/* Bottom Notes, Signature & Free Attribution Footer */}
        <footer className="relative z-10 mt-8 border-t border-slate-200 pt-4">
          <div className="grid grid-cols-12 items-end gap-6">
            <div className="col-span-8">
              {invoice.notes && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Notes &amp; Payment Terms
                  </p>
                  <p className="mt-1 whitespace-pre-line text-[10.5px] leading-relaxed text-slate-600">
                    {invoice.notes}
                  </p>
                </div>
              )}
            </div>
            <div className="col-span-4 text-right">
              {invoice.signatureText && (
                <div className="inline-block border-t border-slate-300 pt-1.5 text-[10.5px] font-medium italic text-slate-600">
                  {invoice.signatureText}
                </div>
              )}
            </div>
          </div>

          {!invoice.removeBranding && (
            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[9.5px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/robqtech-logo.jpg"
                  alt=""
                  aria-hidden="true"
                  className="h-4 w-4 object-contain opacity-85"
                />
                <span>
                  Generated with{" "}
                  <strong className="font-semibold text-slate-500">
                    RobQTech Billing
                  </strong>{" "}
                  &bull; robqtech.co.za
                </span>
              </span>
              <span>Thank you for your business</span>
            </div>
          )}
        </footer>
      </article>
    </div>
  );
}

export const InvoicePreview = React.memo(InvoicePreviewInner);
