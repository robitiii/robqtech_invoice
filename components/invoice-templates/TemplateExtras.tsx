import React from "react";
import { DocumentStatus } from "@/types/invoice";
import { TemplateDocumentModel, formatMoneyCents } from "./types";

const STATUS_BADGE_MAP: Record<DocumentStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700 ring-slate-300",
  SENT: "bg-sky-50 text-sky-700 ring-sky-200",
  APPROVED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  DEPOSIT_DUE: "bg-amber-50 text-amber-800 ring-amber-200",
  PENDING_VERIFICATION: "bg-amber-50 text-amber-800 ring-amber-200",
  PARTIALLY_PAID: "bg-blue-50 text-blue-700 ring-blue-200",
  PAID: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  OVERDUE: "bg-rose-50 text-rose-700 ring-rose-200",
  CREDITED: "bg-slate-100 text-slate-600 ring-slate-300",
};

export function TemplateStatusBadge({ status }: { status?: DocumentStatus }) {
  if (!status) return null;
  const label = status.replace(/_/g, " ");
  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider ring-1 ${STATUS_BADGE_MAP[status]}`}
    >
      {label}
    </span>
  );
}

export function TemplateContextBanners({
  model,
}: {
  model: TemplateDocumentModel;
}) {
  if (!model.creditForInvoiceId && !model.scopeNarrative && !model.externalProposalUrl) {
    return null;
  }

  return (
    <div className="mt-3 space-y-2">
      {(model.creditForInvoiceId || model.creditReason) && (
        <div className="rounded border border-slate-300 bg-slate-50 px-3 py-2 text-[10px] text-slate-700">
          <span className="font-semibold text-slate-900">Credit Adjustment</span>
          {model.creditForInvoiceId && (
            <span className="ml-1.5 font-mono text-slate-600">
              Ref: {model.creditForInvoiceId}
            </span>
          )}
          {model.creditReason && (
            <p className="mt-0.5 text-slate-600">{model.creditReason}</p>
          )}
        </div>
      )}

      {model.scopeNarrative && (
        <div className="rounded border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-[10px] leading-relaxed text-slate-700">
          <p className="mb-1 text-[8.5px] font-semibold uppercase tracking-wider text-slate-500">
            Scope of Work
          </p>
          <p className="whitespace-pre-line">{model.scopeNarrative}</p>
        </div>
      )}

      {model.externalProposalUrl && (
        <p className="text-[9.5px] text-slate-500">
          Attached proposal:{" "}
          <a
            href={model.externalProposalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium underline"
            style={{ color: model.accentColor }}
          >
            {model.externalProposalLabel || model.externalProposalUrl}
          </a>
        </p>
      )}
    </div>
  );
}

export function TemplatePaymentSummary({
  model,
}: {
  model: TemplateDocumentModel;
}) {
  const ps = model.paymentSummary;
  if (!ps) return null;

  return (
    <div className="print-avoid-break rounded border border-slate-200 bg-slate-50/70 p-2.5 text-[9.5px] text-slate-600">
      <p className="mb-1 text-[8.5px] font-semibold uppercase tracking-wider text-slate-500">
        {ps.scheduleLabel ? `Payment Summary - ${ps.scheduleLabel}` : "Payment Summary"}
      </p>
      <div className="space-y-0.5">
        <div className="flex justify-between gap-4">
          <span>Contract Total</span>
          <span className="font-mono font-semibold tabular-nums text-slate-800">
            {formatMoneyCents(ps.contractTotalCents, model.currency)}
          </span>
        </div>
        {ps.previouslyInvoicedCents > 0 && (
          <div className="flex justify-between gap-4">
            <span>Previously Invoiced</span>
            <span className="font-mono tabular-nums">
              {formatMoneyCents(ps.previouslyInvoicedCents, model.currency)}
            </span>
          </div>
        )}
        {ps.previouslyPaidCents > 0 && (
          <div className="flex justify-between gap-4">
            <span>Previously Paid</span>
            <span className="font-mono tabular-nums text-emerald-700">
              {formatMoneyCents(ps.previouslyPaidCents, model.currency)}
            </span>
          </div>
        )}
        <div className="flex justify-between gap-4 font-semibold text-slate-900">
          <span>This Invoice Due</span>
          <span className="font-mono tabular-nums">
            {formatMoneyCents(ps.thisInvoiceDueCents, model.currency)}
          </span>
        </div>
        {ps.remainingUnbilledCents > 0 && (
          <div className="flex justify-between gap-4">
            <span>Remaining Unbilled</span>
            <span className="font-mono tabular-nums">
              {formatMoneyCents(ps.remainingUnbilledCents, model.currency)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export function TemplateA4Footer({
  model,
}: {
  model: TemplateDocumentModel;
}) {
  const hasNotes = Boolean(model.notes || model.paymentTerms || model.signatureText);

  return (
    <footer className="relative z-10 mt-6 border-t border-slate-200 pt-3.5">
      {hasNotes && (
        <div className="grid grid-cols-12 items-end gap-5">
          <div className="col-span-8 space-y-2">
            {model.notes && (
              <div>
                <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                  Notes
                </p>
                <p className="mt-0.5 whitespace-pre-line text-[10px] leading-relaxed text-slate-600">
                  {model.notes}
                </p>
              </div>
            )}
            {model.paymentTerms && (
              <div>
                <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                  Payment Terms
                </p>
                <p className="mt-0.5 whitespace-pre-line text-[10px] leading-relaxed text-slate-600">
                  {model.paymentTerms}
                </p>
              </div>
            )}
          </div>
          <div className="col-span-4 text-right">
            {model.signatureText && (
              <div className="inline-block border-t border-slate-300 pt-1.5 text-[10px] font-medium italic text-slate-600">
                {model.signatureText}
              </div>
            )}
          </div>
        </div>
      )}

      {!model.removeBranding && (
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[9.5px] text-slate-400">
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
              &middot; robqtech.co.za
            </span>
          </span>
          <span>Thank you for your business</span>
        </div>
      )}
    </footer>
  );
}

export function TemplateWatermark({
  removeBranding,
}: {
  removeBranding: boolean;
}) {
  if (removeBranding) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden select-none"
    >
      <div className="flex -rotate-30 flex-col items-center justify-center gap-3 opacity-[0.06]">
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
  );
}
