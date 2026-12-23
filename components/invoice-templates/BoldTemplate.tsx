import React from "react";
import {
  SAMPLE_CLIENT,
  SAMPLE_ITEMS,
  SAMPLE_SELLER,
  TemplateComponentProps,
  formatZarCents,
} from "./types";

export function BoldTemplate({ options, totals }: TemplateComponentProps) {
  const { accentColor, showVat, showPoNumber, showBanking, showPaymentSummary, docType } =
    options;

  return (
    <div className="flex h-full bg-white text-[10px] leading-snug text-slate-900">
      {/* Signature vertical accent rail */}
      <div className="w-2.5 shrink-0" style={{ backgroundColor: accentColor }} />

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-display text-[16px] font-bold tracking-tight text-slate-950">
                {totals.heading}
              </p>
              <p className="mt-0.5 font-mono text-[10px] font-semibold tabular-nums text-slate-500">
                {totals.docNumber}
              </p>
            </div>
            <div className="text-right">
              <p className="font-display text-[11.5px] font-bold text-slate-900">
                {SAMPLE_SELLER.name}
              </p>
              <p className="text-[9px] text-slate-500">{SAMPLE_SELLER.phone}</p>
              {showVat && (
                <p className="font-mono text-[8.5px] text-slate-500">
                  VAT {SAMPLE_SELLER.vatNumber}
                </p>
              )}
            </div>
          </div>

          {/* High-contrast total callout strip */}
          <div
            className="mt-4 flex items-center justify-between rounded-md px-3.5 py-2.5 text-white"
            style={{ backgroundColor: accentColor }}
          >
            <div>
              <p className="text-[8.5px] font-semibold uppercase tracking-wider text-white/80">
                {docType === "DEPOSIT_INVOICE" ? "50% Deposit Due" : "Total Due"}
              </p>
              <p className="text-[9px] text-white/90">
                {totals.dueLabel}: {totals.dueDate}
              </p>
            </div>
            <p className="font-display text-[16px] font-bold tabular-nums">
              {formatZarCents(totals.amountDueCents)}
            </p>
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-3 text-[9px]">
            <div>
              <p className="font-semibold uppercase tracking-wider text-slate-400">
                Billed To
              </p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {SAMPLE_CLIENT.name}
              </p>
              <p className="text-slate-500">{SAMPLE_CLIENT.address}</p>
              {showVat && docType !== "QUOTE" && (
                <p className="font-mono text-slate-500">
                  VAT {SAMPLE_CLIENT.vatNumber}
                </p>
              )}
            </div>
            <div className="text-right">
              <p className="font-semibold uppercase tracking-wider text-slate-400">
                Document Details
              </p>
              <p className="mt-0.5 text-slate-700">Issued: {totals.issueDate}</p>
              {showPoNumber && (
                <p className="font-mono text-slate-700">PO: {totals.poNumber}</p>
              )}
            </div>
          </div>

          <table className="mt-4 w-full table-fixed border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-900 text-[8.5px] font-semibold uppercase tracking-wider text-slate-900">
                <th className="py-1.5 pr-2">Description</th>
                <th className="w-[36px] py-1.5 text-right">Qty</th>
                <th className="w-[82px] py-1.5 text-right">Rate</th>
                <th className="w-[84px] py-1.5 text-right">Total</th>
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

          <div className="print-avoid-break mt-4 space-y-1 border-t border-slate-200 pt-2.5 text-[9.5px]">
            <div className="flex justify-end gap-6 text-slate-600">
              <span>Subtotal</span>
              <span className="w-[84px] text-right font-mono tabular-nums">
                {formatZarCents(totals.subtotalCents)}
              </span>
            </div>
            {showVat && (
              <div className="flex justify-end gap-6 text-slate-600">
                <span>15% SARS VAT</span>
                <span className="w-[84px] text-right font-mono tabular-nums">
                  {formatZarCents(totals.vatCents)}
                </span>
              </div>
            )}
            <div className="flex justify-end gap-6 font-bold text-slate-950">
              <span>Contract Total</span>
              <span className="w-[84px] text-right font-mono tabular-nums">
                {formatZarCents(totals.contractTotalCents)}
              </span>
            </div>
          </div>

          {(showBanking || showPaymentSummary) && (
            <div className="print-avoid-break mt-4 grid grid-cols-2 gap-3 text-[8.5px] text-slate-600">
              {showBanking && (
                <div className="rounded bg-slate-50 p-2.5">
                  <p className="font-semibold uppercase tracking-wider text-slate-500">
                    SA EFT &amp; PayShap
                  </p>
                  <p className="mt-0.5 font-medium text-slate-800">
                    {SAMPLE_SELLER.bankName}
                  </p>
                  <p className="font-mono tabular-nums">
                    {SAMPLE_SELLER.accountNumber} ({SAMPLE_SELLER.branchCode})
                  </p>
                  <p className="font-mono">{SAMPLE_SELLER.payShapId}</p>
                </div>
              )}
              {showPaymentSummary && (
                <div className="rounded bg-slate-50 p-2.5">
                  <p className="font-semibold uppercase tracking-wider text-slate-500">
                    Payment Summary
                  </p>
                  <p className="mt-0.5 flex justify-between">
                    <span>This Due</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-800">
                      {formatZarCents(totals.amountDueCents)}
                    </span>
                  </p>
                  <p className="flex justify-between">
                    <span>Unbilled</span>
                    <span className="font-mono tabular-nums">
                      {formatZarCents(totals.remainingUnbilledCents)}
                    </span>
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 pt-2.5 text-[8.5px] text-slate-400">
          {SAMPLE_SELLER.email} &middot; Use {totals.docNumber} as EFT reference
        </div>
      </div>
    </div>
  );
}
