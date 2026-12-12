import React, { Suspense } from "react";
import Link from "next/link";
import { ensureSchema, getSql } from "@/lib/db";
import { getUserEntitlements } from "@/lib/entitlements";
import { calculateInvoiceTotals, formatCurrency } from "@/lib/invoice-utils";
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
  const rows = await sql`
    SELECT user_id, document_type, payload_json, payment_link_url,
           approved_at, approved_by, converted_invoice_id
    FROM invoices
    WHERE id = ${id}
    LIMIT 1
  `;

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

  const invoice = rows[0].payload_json as Invoice;
  const ownerId = String(rows[0].user_id);
  const entitlements = await getUserEntitlements(ownerId);
  const canApproveQuote = entitlements.plan === "PRO";
  const approvedAt = rows[0].approved_at
    ? String(rows[0].approved_at)
    : invoice.approvedAt ?? null;
  const convertedInvoiceId = rows[0].converted_invoice_id
    ? String(rows[0].converted_invoice_id)
    : invoice.convertedInvoiceId ?? null;

  const paymentLinkUrl = entitlements.canEmbedPayNow
    ? (rows[0].payment_link_url as string | null) ??
      (invoice.payNowEnabled ? invoice.payNowUrl : null)
    : null;
  const totals = calculateInvoiceTotals(invoice);
  const balanceLabel = formatCurrency(totals.balanceDue, invoice.currency);
  const totalLabel = formatCurrency(totals.total, invoice.currency);
  const isPaid = invoice.status === "PAID" || totals.balanceDue <= 0;

  return (
    <div className="min-h-screen bg-slate-100">
      <HostedInvoiceActions
        invoiceId={id}
        documentType={invoice.documentType}
        payNowUrl={paymentLinkUrl}
        isPaid={isPaid}
        balanceLabel={balanceLabel}
        totalLabel={totalLabel}
        canApproveQuote={canApproveQuote}
        initialApprovedAt={approvedAt}
        initialConvertedInvoiceId={convertedInvoiceId}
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
