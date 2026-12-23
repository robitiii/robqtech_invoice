import React from "react";
import {
  SAMPLE_CLIENT,
  SAMPLE_ITEMS,
  SAMPLE_SELLER,
  TemplateComponentProps,
  formatZarCents,
} from "./types";

export function CompactTemplate({ options, totals }: TemplateComponentProps) {
  const { accentColor, showVat, showPoNumber, showBanking, showPaymentSummary, docType } =
    options;

  return (
    <div className="flex h-full flex-col justify-between bg-white text-slate-900">
      <div>
        <div className="h-1.5 w-full" style={{ backgroundColor: accentColor }} />
        <div className="p-5 text-[10.5px] leading-snug">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3.5">
            <div>
              <p className="font-display text-[13px] font-bold tracking-tight text-slate-900">
                {SAMPLE_SELLER.name}
              </p>
              <p className="mt-0.5 text-[9.5px] text-slate-500">
                {SAMPLE_SELLER.address}
              </p>
              <p className="text-[9.5px] text-slate-500">
                {SAMPLE_SELLER.email} &middot; {SAMPLE_SELLER.phone}
              </p>
              {showVat && (
                <p className="mt-0.5 font-mono text-[9px] text-slate-600">
                  VAT No: {SAMPLE_SELLER.vatNumber}
                </p>
              )}
            </div>
            <div className="text-right">
              <p
                className="font-display text-[14px] font-bold tracking-tight"
                style={{ color: accentColor }}
              >
                {totals.heading}
              </p>
              <p className="mt-0.5 font-mono text-[10px] font-semibold text-slate-800">
                {totals.docNumber}
              </p>
              <p className="mt-0.5 text-[9.5px] text-slate-500">
                Issued: {totals.issueDate}
              </p>
              <p className="text-[9.5px] text-slate-500">
                {totals.dueLabel}: {totals.dueDate}
              </p>
              {showPoNumber && (
                <p className="font-mono text-[9px] text-slate-600">
                  PO: {totals.poNumber}
                </p>
              )}
            </div>
          </div>

          <div className="mt-3 flex items-start justify-between gap-4">
            <div>
              <p className="text-[8.5px] font-semibold uppercase tracking-wider text-slate-400">
                Bill To
              </p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {SAMPLE_CLIENT.name}
              </p>
              <p className="text-[9.5px] text-slate-500">{SAMPLE_CLIENT.address}</p>
              {showVat && docType !== "QUOTE" && (
                <p className="font-mono text-[9px] text-slate-600">
                  VAT No: {SAMPLE_CLIENT.vatNumber}
                </p>
              )}
            </div>
          </div>

          <table className="mt-3.5 w-full table-fixed border-collapse text-left">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50 text-[8.5px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-1.5 pr-2">Description</th>
                <th className="w-[40px] py-1.5 text-right">Qty</th>
                <th className="w-[82px] py-1.5 text-right">Rate</th>
                <th className="w-[86px] py-1.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {SAMPLE_ITEMS.map((item) => (
                <tr key={item.id}>
                  <td className="truncate py-2 pr-2 font-medium text-slate-800">
                    {item.description}
                  </td>
                  <td className="py-2 text-right font-mono tabular-nums text-slate-600">
                    {item.qty}
                  </td>
                  <td className="py-2 text-right font-mono tabular-nums text-slate-600">
                    {formatZarCents(item.unitPriceCents)}
                  </td>
                  <td className="py-2 text-right font-mono font-semibold tabular-nums text-slate-900">
                    {formatZarCents(item.qty * item.unitPriceCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="print-avoid-break mt-4 grid grid-cols-12 gap-3 border-t border-slate-200 pt-3">
            <div className="col-span-6 space-y-2">
              {showBanking && (
                <div className="rounded border border-slate-200 bg-slate-50 p-2.5 text-[9px] text-slate-600">
                  <p className="font-semibold uppercase tracking-wider text-slate-500">
                    EFT &amp; PayShap
                  </p>
                  <p className="mt-1 font-medium text-slate-800">
                    {SAMPLE_SELLER.bankName} &middot; {SAMPLE_SELLER.branchCode}
                  </p>
                  <p className="font-mono tabular-nums">
                    Acc: {SAMPLE_SELLER.accountNumber}
                  </p>
                  <p className="font-mono">PayShap: {SAMPLE_SELLER.payShapId}</p>
                </div>
              )}
              {showPaymentSummary && (
                <div className="rounded border border-slate-200 p-2 text-[9px] text-slate-600">
                  <div className="flex justify-between">
                    <span>Contract Total</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-800">
                      {formatZarCents(totals.contractTotalCents)}
                    </span>
                  </div>
                  {totals.remainingUnbilledCents > 0 && (
                    <div className="mt-0.5 flex justify-between">
                      <span>Remaining Unbilled</span>
                      <span className="font-mono tabular-nums">
                        {formatZarCents(totals.remainingUnbilledCents)}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="col-span-6 space-y-1 text-[10px]">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal {showVat ? "(Excl. VAT)" : ""}</span>
                <span className="font-mono tabular-nums">
                  {formatZarCents(totals.subtotalCents)}
                </span>
              </div>
              {showVat && (
                <div className="flex justify-between text-slate-600">
                  <span>15% SARS VAT</span>
                  <span className="font-mono tabular-nums">
                    {formatZarCents(totals.vatCents)}
                  </span>
                </div>
              )}
              <div
                className="mt-1.5 flex justify-between border-t-2 pt-1.5 font-display text-[12px] font-bold text-slate-900"
                style={{ borderColor: accentColor }}
              >
                <span>{docType === "DEPOSIT_INVOICE" ? "50% Deposit Due" : "Total Due"}</span>
                <span className="font-mono tabular-nums">
                  {formatZarCents(totals.amountDueCents)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-100 px-5 py-2.5 text-[8.5px] text-slate-400">
        Reference: {totals.docNumber} &middot; Issued with RobQTech Billing
      </div>
    </div>
  );
}
