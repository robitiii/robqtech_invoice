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

export function ExecutiveTemplate(props: TemplateComponentProps) {
  const model = resolveTemplateModel(props);
  const isA4 = props.mode === "a4";
  const fmt = (cents: number) => formatMoneyCents(cents, model.currency);

  return (
    <div className="relative flex h-full flex-col justify-between bg-white text-[10px] leading-snug text-slate-900">
      {isA4 && <TemplateWatermark removeBranding={model.removeBranding} />}

      <div className="relative z-10">
        {/* Dark corporate header band */}
        <div
          className={`bg-[#0b1120] text-white ${
            isA4 ? "px-[14mm] py-6" : "px-5 py-4"
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              {model.seller.logoDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={model.seller.logoDataUrl}
                  alt={model.seller.name}
                  className="h-11 w-auto max-w-[120px] rounded bg-white p-1 object-contain"
                />
              )}
              <div>
                <p className="font-display text-[13.5px] font-bold tracking-tight text-white">
                  {model.seller.name}
                </p>
                {model.seller.address && (
                  <p className="mt-0.5 whitespace-pre-line text-[9px] text-slate-400">
                    {model.seller.address}
                  </p>
                )}
                {model.showVat && model.seller.vatNumber && (
                  <p className="font-mono text-[8.5px] text-slate-300">
                    SARS VAT No: {model.seller.vatNumber}
                  </p>
                )}
              </div>
            </div>
            <div className="text-right">
              {isA4 && model.status && (
                <div className="mb-1">
                  <TemplateStatusBadge status={model.status} />
                </div>
              )}
              <p className="font-display text-[14px] font-bold tracking-wide text-white">
                {model.heading}
              </p>
              <p className="mt-0.5 font-mono text-[10px] tabular-nums text-sky-300">
                {model.docNumber}
              </p>
            </div>
          </div>
        </div>
        <div className="h-1 w-full" style={{ backgroundColor: model.accentColor }} />

        {/* Structured metadata strip */}
        <div
          className={`grid grid-cols-3 divide-x divide-slate-200 border-b border-slate-200 bg-slate-50 py-2.5 text-[9px] ${
            isA4 ? "px-[14mm]" : "px-5"
          }`}
        >
          <div className="pr-2">
            <p className="font-semibold uppercase tracking-wider text-slate-400">
              Issued
            </p>
            <p className="mt-0.5 font-semibold text-slate-800">{model.issueDate}</p>
          </div>
          <div className="px-3">
            <p className="font-semibold uppercase tracking-wider text-slate-400">
              {model.dueLabel}
            </p>
            <p className="mt-0.5 font-semibold text-slate-800">{model.dueDate}</p>
          </div>
          <div className="pl-3">
            <p className="font-semibold uppercase tracking-wider text-slate-400">
              {model.poNumber ? "Client PO #" : model.projectRef ? "Project Ref" : "Currency"}
            </p>
            <p className="mt-0.5 font-mono font-semibold text-slate-800">
              {model.poNumber || model.projectRef || model.currency}
            </p>
          </div>
        </div>

        <div className={isA4 ? "px-[14mm] py-5 text-[10.5px]" : "p-5"}>
          <div>
            <p className="text-[8.5px] font-semibold uppercase tracking-wider text-slate-400">
              Client Details
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-slate-900">
              {model.client.name}
            </p>
            {(model.client.address || model.client.email) && (
              <p className="text-[9.5px] text-slate-500">
                {[model.client.address, model.client.email]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            {model.showVat && model.docKind !== "QUOTE" && model.client.vatNumber && (
              <p className="font-mono text-[8.5px] text-slate-600">
                VAT No: {model.client.vatNumber}
              </p>
            )}
          </div>

          <TemplateContextBanners model={model} />

          <table className="mt-4 w-full table-fixed border-collapse text-left">
            <thead>
              <tr
                className="border-b-2 text-[8.5px] font-semibold uppercase tracking-wider text-slate-600"
                style={{ borderColor: model.accentColor }}
              >
                <th className="py-1.5 pr-2">Scope / Item</th>
                <th className="w-[42px] py-1.5 text-right">Qty</th>
                <th className="w-[86px] py-1.5 text-right">Rate</th>
                <th className="w-[92px] py-1.5 text-right">Amount</th>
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

          <div className="print-avoid-break mt-4 grid grid-cols-12 gap-3 pt-2">
            <div className="col-span-6 space-y-2 text-[8.5px] text-slate-600">
              {model.showBanking && (
                <div className="rounded border border-slate-200 p-2.5">
                  <p className="font-semibold uppercase tracking-wider text-slate-500">
                    Remittance Details
                  </p>
                  {model.seller.bankName && (
                    <p className="mt-1 font-medium text-slate-800">
                      {model.seller.bankName}
                    </p>
                  )}
                  {model.seller.accountNumber && (
                    <p className="font-mono tabular-nums">
                      Acc {model.seller.accountNumber}
                      {model.seller.branchCode ? ` · ${model.seller.branchCode}` : ""}
                    </p>
                  )}
                  {model.seller.payShapId && (
                    <p className="font-mono">PayShap {model.seller.payShapId}</p>
                  )}
                </div>
              )}
              <TemplatePaymentSummary model={model} />
            </div>

            <div className="col-span-6">
              <div className="space-y-1.5 rounded border border-slate-200 bg-slate-50 p-3 text-[9.5px]">
                <div className="flex justify-between text-slate-600">
                  <span>Excl. VAT Subtotal</span>
                  <span className="font-mono tabular-nums">
                    {fmt(model.subtotalCents)}
                  </span>
                </div>
                {model.discountCents > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>{model.discountLabel}</span>
                    <span className="font-mono tabular-nums text-rose-600">
                      -{fmt(model.discountCents)}
                    </span>
                  </div>
                )}
                {model.showVat && (
                  <div className="flex justify-between text-slate-600">
                    <span>15% SARS VAT</span>
                    <span className="font-mono tabular-nums">
                      {fmt(model.vatCents)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-1.5 font-semibold text-slate-800">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">
                    {fmt(model.totalCents)}
                  </span>
                </div>
                {model.amountPaidCents > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Paid / Deposit</span>
                    <span className="font-mono tabular-nums text-emerald-700">
                      -{fmt(model.amountPaidCents)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-300 pt-2 font-display text-[12px] font-bold text-[#0b1120]">
                  <span>{model.dueAmountLabel}</span>
                  <span className="font-mono tabular-nums">
                    {fmt(model.amountDueCents)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isA4 ? (
        <div className="relative z-10 px-[14mm] pb-[10mm]">
          <TemplateA4Footer model={model} />
        </div>
      ) : (
        <div className="border-t border-slate-200 bg-slate-50 px-5 py-2 text-[8.5px] text-slate-500">
          {model.seller.phone} &middot; {model.seller.email}
        </div>
      )}
    </div>
  );
}
