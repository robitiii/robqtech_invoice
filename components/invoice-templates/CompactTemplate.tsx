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

export function CompactTemplate(props: TemplateComponentProps) {
  const model = resolveTemplateModel(props);
  const isA4 = props.mode === "a4";
  const fmt = (cents: number) => formatMoneyCents(cents, model.currency);

  return (
    <div className="relative flex h-full flex-col justify-between bg-white text-slate-900">
      {isA4 && <TemplateWatermark removeBranding={model.removeBranding} />}

      <div className="relative z-10">
        <div
          className={isA4 ? "h-2 w-full" : "h-1.5 w-full"}
          style={{ backgroundColor: model.accentColor }}
        />
        <div
          className={
            isA4
              ? "px-[14mm] pb-4 pt-[10mm] text-[11px] leading-snug"
              : "p-5 text-[10.5px] leading-snug"
          }
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3.5">
            <div className="flex items-start gap-3">
              {model.seller.logoDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={model.seller.logoDataUrl}
                  alt={model.seller.name}
                  className="h-12 w-auto max-w-[120px] object-contain"
                />
              )}
              <div>
                <p className="font-display text-[13px] font-bold tracking-tight text-slate-900">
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
                  <p className="mt-0.5 font-mono text-[9px] text-slate-600">
                    VAT No: {model.seller.vatNumber}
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
              <p
                className="font-display text-[15px] font-bold tracking-tight"
                style={{ color: model.accentColor }}
              >
                {model.heading}
              </p>
              <p className="mt-0.5 font-mono text-[10.5px] font-semibold tabular-nums text-slate-800">
                {model.docNumber}
              </p>
              <p className="mt-0.5 text-[9.5px] text-slate-500">
                Issued: {model.issueDate}
              </p>
              <p className="text-[9.5px] text-slate-500">
                {model.dueLabel}: {model.dueDate}
              </p>
              {model.poNumber && (
                <p className="font-mono text-[9px] text-slate-600">
                  PO: {model.poNumber}
                </p>
              )}
              {model.projectRef && (
                <p className="font-mono text-[9px] text-slate-600">
                  Project: {model.projectRef}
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
                {model.client.name}
              </p>
              {model.client.address && (
                <p className="whitespace-pre-line text-[9.5px] text-slate-500">
                  {model.client.address}
                </p>
              )}
              {(model.client.email || model.client.phone) && (
                <p className="text-[9.5px] text-slate-500">
                  {[model.client.email, model.client.phone]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
              {model.showVat && model.docKind !== "QUOTE" && model.client.vatNumber && (
                <p className="font-mono text-[9px] text-slate-600">
                  VAT No: {model.client.vatNumber}
                </p>
              )}
            </div>
          </div>

          <TemplateContextBanners model={model} />

          <table className="mt-3.5 w-full table-fixed border-collapse text-left">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50 text-[8.5px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-1.5 pr-2">Description</th>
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

          <div className="print-avoid-break mt-4 grid grid-cols-12 gap-3 border-t border-slate-200 pt-3">
            <div className="col-span-6 space-y-2">
              {model.showBanking && (
                <div className="rounded border border-slate-200 bg-slate-50 p-2.5 text-[9px] text-slate-600">
                  <p className="font-semibold uppercase tracking-wider text-slate-500">
                    EFT &amp; PayShap
                  </p>
                  {model.seller.bankName && (
                    <p className="mt-1 font-medium text-slate-800">
                      {model.seller.bankName}
                      {model.seller.branchCode ? ` · ${model.seller.branchCode}` : ""}
                    </p>
                  )}
                  {model.seller.accountHolder && (
                    <p className="text-slate-600">{model.seller.accountHolder}</p>
                  )}
                  {model.seller.accountNumber && (
                    <p className="font-mono tabular-nums">
                      Acc: {model.seller.accountNumber}
                    </p>
                  )}
                  {model.seller.payShapId && (
                    <p className="font-mono">PayShap: {model.seller.payShapId}</p>
                  )}
                  <p className="mt-0.5 font-mono text-slate-500">
                    Ref: {model.docNumber}
                  </p>
                </div>
              )}
              <TemplatePaymentSummary model={model} />
            </div>

            <div className="col-span-6 space-y-1 text-[10px]">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal {model.showVat ? "(Excl. VAT)" : ""}</span>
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
              <div className="flex justify-between border-t border-slate-200 pt-1 font-semibold text-slate-800">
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
              <div
                className="mt-1.5 flex justify-between border-t-2 pt-1.5 font-display text-[12px] font-bold text-slate-900"
                style={{ borderColor: model.accentColor }}
              >
                <span>{model.dueAmountLabel}</span>
                <span className="font-mono tabular-nums">
                  {fmt(model.amountDueCents)}
                </span>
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
        <div className="border-t border-slate-100 px-5 py-2.5 text-[8.5px] text-slate-400">
          Reference: {model.docNumber} &middot; Issued with RobQTech Billing
        </div>
      )}
    </div>
  );
}
