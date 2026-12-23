import React from "react";
import {
  SAMPLE_CLIENT,
  SAMPLE_ITEMS,
  SAMPLE_SELLER,
  TemplateComponentProps,
  formatZarCents,
} from "./types";

export function ExecutiveTemplate({ options, totals }: TemplateComponentProps) {
  const { accentColor, showVat, showPoNumber, showBanking, showPaymentSummary, docType } =
    options;

  return (
    <div className="flex h-full flex-col justify-between bg-white text-[10px] leading-snug text-slate-900">
      <div>
        {/* Dark corporate header band */}
        <div className="bg-[#0b1120] px-5 py-4 text-white">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-display text-[13px] font-bold tracking-tight text-white">
                {SAMPLE_SELLER.name}
              </p>
              <p className="mt-0.5 text-[9px] text-slate-400">
                {SAMPLE_SELLER.address}
              </p>
              {showVat && (
                <p className="font-mono text-[8.5px] text-slate-300">
                  SARS VAT No: {SAMPLE_SELLER.vatNumber}
                </p>
              )}
            </div>
            <div className="text-right">
              <p className="font-display text-[13px] font-bold tracking-wide text-white">
                {totals.heading}
              </p>
              <p className="mt-0.5 font-mono text-[10px] tabular-nums text-sky-300">
                {totals.docNumber}
              </p>
            </div>
          </div>
        </div>
        <div className="h-1 w-full" style={{ backgroundColor: accentColor }} />

        {/* Structured metadata strip */}
        <div className="grid grid-cols-3 divide-x divide-slate-200 border-b border-slate-200 bg-slate-50 px-5 py-2.5 text-[9px]">
          <div className="pr-2">
            <p className="font-semibold uppercase tracking-wider text-slate-400">
              Issued
            </p>
            <p className="mt-0.5 font-semibold text-slate-800">{totals.issueDate}</p>
          </div>
          <div className="px-3">
            <p className="font-semibold uppercase tracking-wider text-slate-400">
              {totals.dueLabel}
            </p>
            <p className="mt-0.5 font-semibold text-slate-800">{totals.dueDate}</p>
          </div>
          <div className="pl-3">
            <p className="font-semibold uppercase tracking-wider text-slate-400">
              {showPoNumber ? "Client PO #" : "Currency"}
            </p>
            <p className="mt-0.5 font-mono font-semibold text-slate-800">
              {showPoNumber ? totals.poNumber : "ZAR"}
            </p>
          </div>
        </div>

        <div className="p-5">
          <div>
            <p className="text-[8.5px] font-semibold uppercase tracking-wider text-slate-400">
              Client Details
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-slate-900">
              {SAMPLE_CLIENT.name}
            </p>
            <p className="text-[9px] text-slate-500">
              {SAMPLE_CLIENT.address} &middot; {SAMPLE_CLIENT.email}
            </p>
            {showVat && docType !== "QUOTE" && (
              <p className="font-mono text-[8.5px] text-slate-600">
                VAT No: {SAMPLE_CLIENT.vatNumber}
              </p>
            )}
          </div>

          <table className="mt-4 w-full table-fixed border-collapse text-left">
            <thead>
              <tr
                className="border-b-2 text-[8.5px] font-semibold uppercase tracking-wider text-slate-600"
                style={{ borderColor: accentColor }}
              >
                <th className="py-1.5 pr-2">Scope / Item</th>
                <th className="w-[38px] py-1.5 text-right">Qty</th>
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

          <div className="print-avoid-break mt-4 grid grid-cols-12 gap-3 pt-2">
            <div className="col-span-6 space-y-2 text-[8.5px] text-slate-600">
              {showBanking && (
                <div className="rounded border border-slate-200 p-2.5">
                  <p className="font-semibold uppercase tracking-wider text-slate-500">
                    Remittance Details
                  </p>
                  <p className="mt-1 font-medium text-slate-800">
                    {SAMPLE_SELLER.bankName}
                  </p>
                  <p className="font-mono tabular-nums">
                    Acc {SAMPLE_SELLER.accountNumber} &middot; {SAMPLE_SELLER.branchCode}
                  </p>
                  <p className="font-mono">PayShap {SAMPLE_SELLER.payShapId}</p>
                </div>
              )}
              {showPaymentSummary && (
                <div className="rounded bg-slate-50 p-2">
                  <div className="flex justify-between">
                    <span>Total Contract</span>
                    <span className="font-mono tabular-nums font-semibold">
                      {formatZarCents(totals.contractTotalCents)}
                    </span>
                  </div>
                  {totals.remainingUnbilledCents > 0 && (
                    <div className="mt-0.5 flex justify-between text-slate-500">
                      <span>Balance After Deposit</span>
                      <span className="font-mono tabular-nums">
                        {formatZarCents(totals.remainingUnbilledCents)}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="col-span-6">
              <div className="space-y-1.5 rounded border border-slate-200 bg-slate-50 p-3 text-[9.5px]">
                <div className="flex justify-between text-slate-600">
                  <span>Excl. VAT Subtotal</span>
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
                <div className="flex justify-between border-t border-slate-300 pt-2 font-display text-[12px] font-bold text-[#0b1120]">
                  <span>{docType === "DEPOSIT_INVOICE" ? "Deposit Due" : "Total Due"}</span>
                  <span className="font-mono tabular-nums">
                    {formatZarCents(totals.amountDueCents)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 bg-slate-50 px-5 py-2 text-[8.5px] text-slate-500">
        {SAMPLE_SELLER.phone} &middot; {SAMPLE_SELLER.email}
      </div>
    </div>
  );
}
