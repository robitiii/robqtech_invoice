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

export function CleanTemplate(props: TemplateComponentProps) {
  const model = resolveTemplateModel(props);
  const isA4 = props.mode === "a4";
  const fmt = (cents: number) => formatMoneyCents(cents, model.currency);

  return (
    <div
      className={`relative flex h-full flex-col justify-between bg-white text-slate-900 ${
        isA4
          ? "px-[16mm] pb-[12mm] pt-[14mm] text-[11px] leading-relaxed"
          : "p-6 text-[10.5px] leading-relaxed"
      }`}
    >
      {isA4 && <TemplateWatermark removeBranding={model.removeBranding} />}

      <div className="relative z-10">
        <div className="flex items-start justify-between gap-6">
          <div className="flex items-start gap-3.5">
            {model.seller.logoDataUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={model.seller.logoDataUrl}
                alt={model.seller.name}
                className="h-12 w-auto max-w-[130px] object-contain"
              />
            )}
            <div>
              <div
                className="mb-2 h-1 w-8 rounded-full"
                style={{ backgroundColor: model.accentColor }}
              />
              <p className="font-display text-[14px] font-bold tracking-tight text-slate-950">
                {model.seller.name}
              </p>
              {model.seller.address && (
                <p className="mt-0.5 whitespace-pre-line text-[9.5px] text-slate-500">
                  {model.seller.address}
                </p>
              )}
              {(model.seller.email || model.seller.phone) && (
                <p className="text-[9.5px] text-slate-500">
                  {[model.seller.email, model.seller.phone]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
              {model.showVat && model.seller.vatNumber && (
                <p className="font-mono text-[9px] text-slate-500">
                  VAT {model.seller.vatNumber}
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
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              {model.heading}
            </p>
            <p className="mt-0.5 font-mono text-[13px] font-semibold tabular-nums text-slate-900">
              {model.docNumber}
            </p>
            {model.poNumber && (
              <p className="mt-0.5 font-mono text-[9px] text-slate-500">
                PO {model.poNumber}
              </p>
            )}
            {model.projectRef && (
              <p className="font-mono text-[9px] text-slate-500">
                Ref {model.projectRef}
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
              {model.client.name}
            </p>
            {model.client.address && (
              <p className="whitespace-pre-line text-slate-500">
                {model.client.address}
              </p>
            )}
            {(model.client.email || model.client.phone) && (
              <p className="text-slate-500">
                {[model.client.email, model.client.phone]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            {model.showVat && model.docKind !== "QUOTE" && model.client.vatNumber && (
              <p className="font-mono text-[9px] text-slate-500">
                VAT {model.client.vatNumber}
              </p>
            )}
          </div>
          <div className="col-span-3">
            <p className="text-[8.5px] font-semibold uppercase tracking-wider text-slate-400">
              Issue Date
            </p>
            <p className="mt-1 font-medium text-slate-800">{model.issueDate}</p>
          </div>
          <div className="col-span-3 text-right">
            <p className="text-[8.5px] font-semibold uppercase tracking-wider text-slate-400">
              {model.dueLabel}
            </p>
            <p className="mt-1 font-medium text-slate-800">{model.dueDate}</p>
          </div>
        </div>

        <TemplateContextBanners model={model} />

        <table className="mt-4 w-full table-fixed border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 text-[8.5px] font-semibold uppercase tracking-wider text-slate-400">
              <th className="py-2 pr-2">Line Item</th>
              <th className="w-[42px] py-2 text-right">Qty</th>
              <th className="w-[86px] py-2 text-right">Unit</th>
              <th className="w-[92px] py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {model.items.map((item) => (
              <tr key={item.id}>
                <td className="py-2.5 pr-2 font-medium text-slate-800">
                  <span>{item.description}</span>
                  {model.showVat && !item.taxable && (
                    <span className="ml-1.5 rounded bg-slate-100 px-1 py-0.5 text-[8px] font-semibold uppercase text-slate-500">
                      Zero-rated
                    </span>
                  )}
                </td>
                <td className="py-2.5 text-right font-mono tabular-nums text-slate-500">
                  {item.qty}
                </td>
                <td className="py-2.5 text-right font-mono tabular-nums text-slate-500">
                  {fmt(item.unitPriceCents)}
                </td>
                <td className="py-2.5 text-right font-mono font-medium tabular-nums text-slate-900">
                  {fmt(item.lineTotalCents)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="print-avoid-break mt-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-[52%] space-y-2.5 text-[9px] text-slate-500">
            {model.showBanking && (
              <div>
                <p className="font-semibold uppercase tracking-wider text-slate-400">
                  Payment Details
                </p>
                {model.seller.bankName && (
                  <p className="mt-0.5 text-slate-700">
                    {model.seller.bankName}
                    {model.seller.branchCode
                      ? ` · Branch ${model.seller.branchCode}`
                      : ""}
                  </p>
                )}
                {model.seller.accountHolder && (
                  <p className="text-slate-600">{model.seller.accountHolder}</p>
                )}
                <p className="font-mono tabular-nums">
                  {[
                    model.seller.accountNumber,
                    model.seller.payShapId
                      ? `PayShap ${model.seller.payShapId}`
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            )}
            <TemplatePaymentSummary model={model} />
          </div>

          <div className="w-[46%] space-y-1.5 text-[10px]">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">
                {fmt(model.subtotalCents)}
              </span>
            </div>
            {model.discountCents > 0 && (
              <div className="flex justify-between text-slate-500">
                <span>{model.discountLabel}</span>
                <span className="font-mono tabular-nums text-rose-600">
                  -{fmt(model.discountCents)}
                </span>
              </div>
            )}
            {model.showVat && (
              <div className="flex justify-between text-slate-500">
                <span>15% VAT</span>
                <span className="font-mono tabular-nums">
                  {fmt(model.vatCents)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-100 pt-1.5 font-semibold text-slate-800">
              <span>Total</span>
              <span className="font-mono tabular-nums">
                {fmt(model.totalCents)}
              </span>
            </div>
            {model.amountPaidCents > 0 && (
              <div className="flex justify-between text-slate-500">
                <span>Paid / Deposit</span>
                <span className="font-mono tabular-nums text-emerald-700">
                  -{fmt(model.amountPaidCents)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-2 font-display text-[13px] font-bold text-slate-950">
              <span>{model.dueAmountLabel}</span>
              <span
                className="font-mono tabular-nums"
                style={{ color: model.accentColor }}
              >
                {fmt(model.amountDueCents)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {isA4 ? (
        <TemplateA4Footer model={model} />
      ) : (
        <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-[8.5px] text-slate-400">
          <span>{model.seller.email}</span>
          <span>Thank you for your business</span>
        </div>
      )}
    </div>
  );
}
