import React, { Suspense } from "react";
import { headers } from "next/headers";
import Link from "next/link";
import { ensureSchema, getSql } from "@/lib/db";
import { getUserEntitlements } from "@/lib/entitlements";
import { calculateInvoiceTotals, formatCurrency } from "@/lib/invoice-utils";
import { hydrateInvoiceLogo } from "@/lib/logo-store";
import { resolvePortalHost } from "@/lib/portal-host";
import { HostedInvoiceActions } from "@/components/HostedInvoiceActions";
import { InvoicePreview } from "@/components/InvoicePreview";
import { Invoice } from "@/types/invoice";

async function PublicPortalContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host");
  const resolution = await resolvePortalHost(host);

  if (resolution.kind === "rejected") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <h1 className="text-xl font-bold text-slate-900">Portal Not Found</h1>
        <p className="mt-2 max-w-md text-sm text-slate-600">
          This portal domain is not verified or is no longer active.
        </p>
      </div>
    );
  }

  await ensureSchema();
  const sql = getSql();

  const rows =
    resolution.kind === "custom"
      ? await sql`
          SELECT i.id, i.user_id, i.document_type, i.payload_json, i.payment_link_url,
                 i.approved_at, i.approved_by, i.converted_invoice_id, i.snapshot_hash,
                 bp.profile_json->>'logoDataUrl' AS profile_logo_url
          FROM invoices i
          LEFT JOIN business_profiles bp ON bp.user_id = i.user_id
          WHERE i.user_id = ${resolution.ownerId}
            AND (i.public_token = ${token} OR i.id = ${token})
          LIMIT 1
        `
      : await sql`
          SELECT i.id, i.user_id, i.document_type, i.payload_json, i.payment_link_url,
                 i.approved_at, i.approved_by, i.converted_invoice_id, i.snapshot_hash,
                 bp.profile_json->>'logoDataUrl' AS profile_logo_url
          FROM invoices i
          LEFT JOIN business_profiles bp ON bp.user_id = i.user_id
          WHERE i.public_token = ${token} OR i.id = ${token}
          LIMIT 1
        `;

  if (rows.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <h1 className="text-xl font-bold text-slate-900">Document Not Found</h1>
        <p className="mt-2 max-w-md text-sm text-slate-600">
          This link may have expired or been removed by the sender.
        </p>
        <Link
          href="/"
          className="mt-5 rounded-lg bg-[#0f172a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0284c7]"
        >
          Back to RobQTech Billing
        </Link>
      </div>
    );
  }

  const row = rows[0];
  const invoiceId = String(row.id);
  const ownerId = String(row.user_id);
  const invoice = hydrateInvoiceLogo(
    row.payload_json as Invoice,
    row.profile_logo_url ? String(row.profile_logo_url) : null
  );

  const [entitlements, acceptRows] = await Promise.all([
    getUserEntitlements(ownerId),
    sql`
      SELECT signer_name, snapshot_hash, signature_data_url, created_at
      FROM quote_acceptances
      WHERE quote_id = ${invoiceId} AND action = 'approved'
      ORDER BY created_at DESC
      LIMIT 1
    `,
  ]);

  const canApproveQuote = entitlements.plan === "PRO";
  const approvedAt = row.approved_at
    ? String(row.approved_at)
    : invoice.approvedAt ?? null;
  const convertedInvoiceId = row.converted_invoice_id
    ? String(row.converted_invoice_id)
    : invoice.convertedInvoiceId ?? null;
  const acc = acceptRows[0] ?? null;

  const paymentLinkUrl = entitlements.canEmbedPayNow
    ? (row.payment_link_url as string | null) ??
      (invoice.payNowEnabled ? invoice.payNowUrl : null)
    : null;
  const totals = calculateInvoiceTotals(invoice);
  const balanceLabel = formatCurrency(totals.balanceDue, invoice.currency);
  const totalLabel = formatCurrency(totals.total, invoice.currency);
  const isPaid = invoice.status === "PAID" || totals.balanceDueCents <= 0;

  return (
    <div className="min-h-screen bg-slate-100">
      <HostedInvoiceActions
        invoiceId={invoiceId}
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
                  signerName: row.approved_by ? String(row.approved_by) : "",
                  snapshotHash: row.snapshot_hash
                    ? String(row.snapshot_hash)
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

export default function PublicPortalPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading document...
        </div>
      }
    >
      <PublicPortalContent params={params} />
    </Suspense>
  );
}
