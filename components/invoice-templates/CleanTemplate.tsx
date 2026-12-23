import React from "react";
import {
  SAMPLE_CLIENT,
  SAMPLE_ITEMS,
  SAMPLE_SELLER,
  TemplateComponentProps,
  formatZarCents,
} from "./types";

export function CleanTemplate({ options, totals }: TemplateComponentProps) {
  const { accentColor, showVat, showPoNumber, showBanking, showPaymentSummary, docType } =
    options;

  return (
    <div className="flex h-full flex-col justify-between bg-white p-6 text-[10.5px] leading-relaxed text-slate-900">
      <div>
        <div className="flex items-start justify-between gap-6">
          <div>
            <div
              className="mb-2 h-1 w-8 rounded-full"
              style={{ backgroundColor: accentColor }}
            />
            <p className="font-display text-[14px] font-bold tracking-tight text-slate-950">
              {SAMPLE_SELLER.name}
            </p>
            <p className="mt-0.5 text-[9.5px] text-slate-500">
              {SAMPLE_SELLER.address}
            </p>
            {showVat && (
              <p className="font-mono text-[9px] text-slate-500">
                VAT {SAMPLE_SELLER.vatNumber}
              </p>
            )}
          </div>
          <div className="text-right">
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              {totals.heading}
            </p>
            <p className="mt-0.5 font-mono text-[13px] font-semibold tabular-nums text-slate-900">
              {totals.docNumber}
            </p>
            {showPoNumber && (
              <p className="mt-0.5 font-mono text-[9px] text-slate-500">
                PO {totals.poNumber}
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-12 gap-4 border-y border-slate-100 py-3.5 text-[9.5px]">
          <div className="col-span-6">
            <p className="text-[8.5px] font-semibold uppercase tracking-wider text-slate-400">
              Prepared For
            </p>
            <p className="mt-1 font-semibold text-slate-900">
              {SAMPLE_CLIENT.name}
            </p>
            <p className="text-slate-500">{SAMPLE_CLIENT.address}</p>
            {showVat && docType !== "QUOTE" && (
              <p className="font-mono text-[9px] text-slate-500">
                VAT {SAMPLE_CLIENT.vatNumber}
              </p>
            )}
          </div>
          <div className="col-span-3">
            <p className="text-[8.5px] font-semibold uppercase tracking-wider text-slate-400">
              Issue Date
            </p>
            <p className="mt-1 font-medium text-slate-800">{totals.issueDate}</p>
          </div>
          <div className="col-span-3 text-right">
            <p className="text-[8.5px] font-semibold uppercase tracking-wider text-slate-400">
              {totals.dueLabel}
            </p>
            <p className="mt-1 font-medium text-slate-800">{totals.dueDate}</p>
          </div>
        </div>

        <table className="mt-4 w-full table-fixed border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 text-[8.5px] font-semibold uppercase tracking-wider text-slate-400">
              <th className="py-2 pr-2">Line Item</th>
              <th className="w-[38px] py-2 text-right">Qty</th>
              <th className="w-[82px] py-2 text-right">Unit</th>
              <th className="w-[86px] py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {SAMPLE_ITEMS.map((item) => (
              <tr key={item.id}>
                <td className="truncate py-2.5 pr-2 font-medium text-slate-800">
                  {item.description}
                </td>
                <td className="py-2.5 text-right font-mono tabular-nums text-slate-500">
                  {item.qty}
                </td>
                <td className="py-2.5 text-right font-mono tabular-nums text-slate-500">
                  {formatZarCents(item.unitPriceCents)}
                </td>
                <td className="py-2.5 text-right font-mono font-medium tabular-nums text-slate-900">
                  {formatZarCents(item.qty * item.unitPriceCents)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="print-avoid-break mt-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-[52%] space-y-2 text-[9px] text-slate-500">
            {showBanking && (
              <div>
                <p className="font-semibold uppercase tracking-wider text-slate-400">
                  Payment Details
                </p>
                <p className="mt-0.5 text-slate-700">
                  {SAMPLE_SELLER.bankName} &middot; Branch {SAMPLE_SELLER.branchCode}
                </p>
                <p className="font-mono tabular-nums">
                  {SAMPLE_SELLER.accountNumber} &middot; PayShap {SAMPLE_SELLER.payShapId}
                </p>
              </div>
            )}
            {showPaymentSummary && (
              <div className="border-l-2 pl-2.5" style={{ borderColor: accentColor }}>
                <p className="font-medium text-slate-700">
                  Contract Total:{" "}
                  <span className="font-mono tabular-nums">
                    {formatZarCents(totals.contractTotalCents)}
                  </span>
                </p>
                {totals.remainingUnbilledCents > 0 && (
                  <p>
                    Remaining:{" "}
                    <span className="font-mono tabular-nums">
                      {formatZarCents(totals.remainingUnbilledCents)}
                    </span>
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="w-[46%] space-y-1.5 text-[10px]">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">
                {formatZarCents(totals.subtotalCents)}
              </span>
            </div>
            {showVat && (
              <div className="flex justify-between text-slate-500">
                <span>15% VAT</span>
                <span className="font-mono tabular-nums">
                  {formatZarCents(totals.vatCents)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-2 font-display text-[13px] font-bold text-slate-950">
              <span>{docType === "DEPOSIT_INVOICE" ? "Deposit Due" : "Amount Due"}</span>
              <span className="font-mono tabular-nums" style={{ color: accentColor }}>
                {formatZarCents(totals.amountDueCents)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-[8.5px] text-slate-400">
        <span>{SAMPLE_SELLER.email}</span>
        <span>Thank you for your business</span>
      </div>
    </div>
  );
}
