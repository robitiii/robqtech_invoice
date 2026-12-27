import React, { Suspense } from "react";
import Link from "next/link";
import { ensureSchema, getSql } from "@/lib/db";
import { getUserEntitlements } from "@/lib/entitlements";
import { calculateInvoiceTotals, formatCurrency } from "@/lib/invoice-utils";
import { hydrateInvoiceLogo } from "@/lib/logo-store";
import { InvoicePreview } from "@/components/InvoicePreview";
import { HostedInvoiceActions } from "@/components/HostedInvoiceActions";
import { Invoice } from "@/types/invoice";

async function HostedInvoiceContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await ensureSchema();
  const sql = getSql();
  const [rows, acceptRows] = await Promise.all([
    sql`
      SELECT i.user_id, i.document_type, i.payload_json, i.payment_link_url,
             i.approved_at, i.approved_by, i.converted_invoice_id, i.snapshot_hash,
             bp.profile_json->>'logoDataUrl' AS profile_logo_url
      FROM invoices i
      LEFT JOIN business_profiles bp ON bp.user_id = i.user_id
      WHERE i.id = ${id}
      LIMIT 1
    `,
    sql`
      SELECT signer_name, snapshot_hash, signature_data_url, created_at
      FROM quote_acceptances
      WHERE quote_id = ${id} AND action = 'approved'
      ORDER BY created_at DESC
      LIMIT 1
    `,
  ]);

  if (rows.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <h1 className="text-xl font-bold text-slate-900">Invoice Not Found</h1>
        <p className="mt-2 max-w-md text-sm text-slate-600">
          This invoice link may have expired or been removed by the sender.
        </p>
        <Link
          href="/app"
          className="mt-5 rounded-lg bg-[#0f172a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0284c7]"
        >
          Create an Invoice with RobQTech Billing
        </Link>
      </div>
    );
  }

  const invoice = hydrateInvoiceLogo(
    rows[0].payload_json as Invoice,
    rows[0].profile_logo_url ? String(rows[0].profile_logo_url) : null
  );
  const ownerId = String(rows[0].user_id);
  const entitlements = await getUserEntitlements(ownerId);
  const canApproveQuote = entitlements.plan === "PRO";
  const approvedAt = rows[0].approved_at
    ? String(rows[0].approved_at)
    : invoice.approvedAt ?? null;
  const convertedInvoiceId = rows[0].converted_invoice_id
    ? String(rows[0].converted_invoice_id)
    : invoice.convertedInvoiceId ?? null;
  const acc = acceptRows[0] ?? null;

  const paymentLinkUrl = entitlements.canEmbedPayNow
    ? (rows[0].payment_link_url as string | null) ??
      (invoice.payNowEnabled ? invoice.payNowUrl : null)
    : null;
  const totals = calculateInvoiceTotals(invoice);
  const balanceLabel = formatCurrency(totals.balanceDue, invoice.currency);
  const totalLabel = formatCurrency(totals.total, invoice.currency);
  const isPaid = invoice.status === "PAID" || totals.balanceDueCents <= 0;

  return (
    <div className="min-h-screen bg-slate-100">
      <HostedInvoiceActions
        invoiceId={id}
        documentType={invoice.documentType}
        payNowUrl={paymentLinkUrl}
        externalProposalUrl={invoice.externalProposalUrl || null}
        externalProposalLabel={invoice.externalProposalLabel || null}
        isPaid={isPaid}
        balanceLabel={balanceLabel}
        totalLabel={totalLabel}
        canApproveQuote={canApproveQuote}
        initialApprovedAt={approvedAt}
        initialConvertedInvoiceId={convertedInvoiceId}
        initialAcceptance={
          acc
            ? {
                signerName: String(acc.signer_name ?? ""),
                snapshotHash: String(acc.snapshot_hash ?? ""),
                signatureDataUrl: acc.signature_data_url
                  ? String(acc.signature_data_url)
                  : null,
                createdAt: String(acc.created_at),
              }
            : approvedAt
              ? {
                  signerName: rows[0].approved_by
                    ? String(rows[0].approved_by)
                    : "",
                  snapshotHash: rows[0].snapshot_hash
                    ? String(rows[0].snapshot_hash)
                    : "",
                  signatureDataUrl: null,
                  createdAt: approvedAt,
                }
              : null
        }
      />
      <main className="print-only-container mx-auto max-w-4xl px-4 py-8 print:max-w-none print:p-0">
        <InvoicePreview invoice={invoice} entitlements={entitlements} />
      </main>
    </div>
  );
}

export default function HostedInvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading invoice...
        </div>
      }
    >
      <HostedInvoiceContent params={params} />
    </Suspense>
  );
}
