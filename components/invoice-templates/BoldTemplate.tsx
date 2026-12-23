import React from "react";
import {
  TemplateA4Footer,
  TemplateContextBanners,
  TemplatePaymentSummary,
  TemplateStatusBadge,
  TemplateWatermark,
} from "./TemplateExtras";
import {
  TemplateComponentProps,
  formatMoneyCents,
  resolveTemplateModel,
} from "./types";

export function BoldTemplate(props: TemplateComponentProps) {
  const model = resolveTemplateModel(props);
  const isA4 = props.mode === "a4";
  const fmt = (cents: number) => formatMoneyCents(cents, model.currency);

  return (
    <div className="relative flex h-full bg-white text-[10px] leading-snug text-slate-900">
      {isA4 && <TemplateWatermark removeBranding={model.removeBranding} />}

      {/* Signature vertical accent rail */}
      <div
        className={isA4 ? "relative z-10 w-3 shrink-0" : "w-2.5 shrink-0"}
        style={{ backgroundColor: model.accentColor }}
      />

      <div
        className={`relative z-10 flex flex-1 flex-col justify-between ${
          isA4 ? "px-[14mm] py-[12mm] text-[10.5px]" : "p-5"
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-4">
            <div>
              {isA4 && model.status && (
                <div className="mb-1">
                  <TemplateStatusBadge status={model.status} />
                </div>
              )}
              <p className="font-display text-[17px] font-bold tracking-tight text-slate-950">
                {model.heading}
              </p>
              <p className="mt-0.5 font-mono text-[10.5px] font-semibold tabular-nums text-slate-500">
                {model.docNumber}
              </p>
            </div>
            <div className="flex flex-col items-end text-right">
              {model.seller.logoDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={model.seller.logoDataUrl}
                  alt={model.seller.name}
                  className="mb-1.5 h-10 w-auto max-w-[120px] object-contain"
                />
              )}
              <p className="font-display text-[11.5px] font-bold text-slate-900">
                {model.seller.name}
              </p>
              {model.seller.phone && (
                <p className="text-[9px] text-slate-500">{model.seller.phone}</p>
              )}
              {model.showVat && model.seller.vatNumber && (
                <p className="font-mono text-[8.5px] text-slate-500">
                  VAT {model.seller.vatNumber}
                </p>
              )}
            </div>
          </div>

          {/* High-contrast total callout strip */}
          <div
            className="mt-4 flex items-center justify-between rounded-md px-3.5 py-2.5 text-white"
            style={{ backgroundColor: model.accentColor }}
          >
            <div>
              <p className="text-[8.5px] font-semibold uppercase tracking-wider text-white/80">
                {model.dueAmountLabel}
              </p>
              <p className="text-[9px] text-white/90">
                {model.dueLabel}: {model.dueDate}
              </p>
            </div>
            <p className="font-display text-[17px] font-bold tabular-nums">
              {fmt(model.amountDueCents)}
            </p>
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-3 text-[9.5px]">
            <div>
              <p className="font-semibold uppercase tracking-wider text-slate-400">
                Billed To
              </p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {model.client.name}
              </p>
              {model.client.address && (
                <p className="whitespace-pre-line text-slate-500">
                  {model.client.address}
                </p>
              )}
              {model.showVat && model.docKind !== "QUOTE" && model.client.vatNumber && (
                <p className="font-mono text-slate-500">
                  VAT {model.client.vatNumber}
                </p>
              )}
            </div>
            <div className="text-right">
              <p className="font-semibold uppercase tracking-wider text-slate-400">
                Document Details
              </p>
              <p className="mt-0.5 text-slate-700">Issued: {model.issueDate}</p>
              {model.poNumber && (
                <p className="font-mono text-slate-700">PO: {model.poNumber}</p>
              )}
              {model.projectRef && (
                <p className="font-mono text-slate-700">
                  Ref: {model.projectRef}
                </p>
              )}
            </div>
          </div>

          <TemplateContextBanners model={model} />

          <table className="mt-4 w-full table-fixed border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-900 text-[8.5px] font-semibold uppercase tracking-wider text-slate-900">
                <th className="py-1.5 pr-2">Description</th>
                <th className="w-[40px] py-1.5 text-right">Qty</th>
                <th className="w-[86px] py-1.5 text-right">Rate</th>
                <th className="w-[90px] py-1.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {model.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-2 pr-2 font-medium text-slate-800">
                    <span>{item.description}</span>
                    {model.showVat && !item.taxable && (
                      <span className="ml-1.5 rounded bg-slate-100 px-1 py-0.5 text-[8px] font-semibold uppercase text-slate-500">
                        Zero-rated
                      </span>
                    )}
                  </td>
                  <td className="py-2 text-right font-mono tabular-nums text-slate-600">
                    {item.qty}
                  </td>
                  <td className="py-2 text-right font-mono tabular-nums text-slate-600">
                    {fmt(item.unitPriceCents)}
                  </td>
                  <td className="py-2 text-right font-mono font-semibold tabular-nums text-slate-900">
                    {fmt(item.lineTotalCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="print-avoid-break mt-4 space-y-1 border-t border-slate-200 pt-2.5 text-[9.5px]">
            <div className="flex justify-end gap-6 text-slate-600">
              <span>Subtotal</span>
              <span className="w-[92px] text-right font-mono tabular-nums">
                {fmt(model.subtotalCents)}
              </span>
            </div>
            {model.discountCents > 0 && (
              <div className="flex justify-end gap-6 text-slate-600">
                <span>{model.discountLabel}</span>
                <span className="w-[92px] text-right font-mono tabular-nums text-rose-600">
                  -{fmt(model.discountCents)}
                </span>
              </div>
            )}
            {model.showVat && (
              <div className="flex justify-end gap-6 text-slate-600">
                <span>15% SARS VAT</span>
                <span className="w-[92px] text-right font-mono tabular-nums">
                  {fmt(model.vatCents)}
                </span>
              </div>
            )}
            <div className="flex justify-end gap-6 font-bold text-slate-950">
              <span>Contract Total</span>
              <span className="w-[92px] text-right font-mono tabular-nums">
                {fmt(model.totalCents)}
              </span>
            </div>
            {model.amountPaidCents > 0 && (
              <div className="flex justify-end gap-6 text-slate-600">
                <span>Paid / Deposit</span>
                <span className="w-[92px] text-right font-mono tabular-nums text-emerald-700">
                  -{fmt(model.amountPaidCents)}
                </span>
              </div>
            )}
          </div>

          {(model.showBanking || model.paymentSummary) && (
            <div className="print-avoid-break mt-4 grid grid-cols-2 gap-3 text-[8.5px] text-slate-600">
              {model.showBanking && (
                <div className="rounded bg-slate-50 p-2.5">
                  <p className="font-semibold uppercase tracking-wider text-slate-500">
                    SA EFT &amp; PayShap
                  </p>
                  {model.seller.bankName && (
                    <p className="mt-0.5 font-medium text-slate-800">
                      {model.seller.bankName}
                    </p>
                  )}
                  {model.seller.accountNumber && (
                    <p className="font-mono tabular-nums">
                      {model.seller.accountNumber}
                      {model.seller.branchCode
                        ? ` (${model.seller.branchCode})`
                        : ""}
                    </p>
                  )}
                  {model.seller.payShapId && (
                    <p className="font-mono">{model.seller.payShapId}</p>
                  )}
                </div>
              )}
              <TemplatePaymentSummary model={model} />
            </div>
          )}
        </div>

        {isA4 ? (
          <TemplateA4Footer model={model} />
        ) : (
          <div className="border-t border-slate-100 pt-2.5 text-[8.5px] text-slate-400">
            {model.seller.email} &middot; Use {model.docNumber} as EFT reference
          </div>
        )}
      </div>
    </div>
  );
}
