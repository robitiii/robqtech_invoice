import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { hydrateInvoiceLogo } from "@/lib/logo-store";
import { BusinessProfile, Invoice } from "@/types/invoice";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  await ensureSchema();
  const sql = getSql();

  const rows = await sql`
    SELECT i.payload_json, i.issued_at, i.snapshot_hash, i.amount_paid_cents,
           i.source_quote_id, i.credit_for_invoice_id, i.template_key,
           bp.profile_json->>'logoDataUrl' AS profile_logo_url
    FROM invoices i
    LEFT JOIN business_profiles bp ON bp.user_id = i.user_id
    WHERE i.id = ${id} AND i.user_id = ${userId}
    LIMIT 1
  `;

  if (rows.length === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const row = rows[0];
  const [payments, schedules, acceptances] = await Promise.all([
    sql`
      SELECT id, invoice_id, amount_cents, method, status, reference, note, paid_at, verified_at, created_at
      FROM invoice_payments
      WHERE invoice_id = ${id} AND user_id = ${userId}
      ORDER BY created_at DESC
    `,
    sql`
      SELECT id, quote_id, sort_order, label, percentage, amount_cents, due_label, status, invoice_id, created_at
      FROM payment_schedules
      WHERE quote_id = ${id} AND user_id = ${userId}
      ORDER BY sort_order ASC
    `,
    sql`
      SELECT id, quote_id, action, signer_name, signer_email, accepted_terms,
             signature_data_url, revision_note, snapshot_hash, created_at
      FROM quote_acceptances
      WHERE quote_id = ${id} AND owner_id = ${userId}
      ORDER BY created_at DESC
      LIMIT 10
    `,
  ]);

  const rawInvoice = hydrateInvoiceLogo(
    row.payload_json as Invoice,
    row.profile_logo_url ? (String(row.profile_logo_url) as BusinessProfile["logoDataUrl"]) : null
  );
  const invoice: Invoice = {
    ...rawInvoice,
    issuedAt: row.issued_at ? String(row.issued_at) : rawInvoice.issuedAt ?? null,
    snapshotHash: row.snapshot_hash
      ? String(row.snapshot_hash)
      : rawInvoice.snapshotHash ?? null,
    templateKey: (row.template_key
      ? String(row.template_key)
      : rawInvoice.templateKey ?? "clean") as Invoice["templateKey"],
    sourceQuoteId: row.source_quote_id
      ? String(row.source_quote_id)
      : rawInvoice.sourceQuoteId ?? null,
    creditForInvoiceId: row.credit_for_invoice_id
      ? String(row.credit_for_invoice_id)
      : rawInvoice.creditForInvoiceId ?? null,
  };

  return NextResponse.json(
    {
      invoice,
      meta: {
        issuedAt: row.issued_at ? String(row.issued_at) : null,
        snapshotHash: row.snapshot_hash ? String(row.snapshot_hash) : null,
        amountPaidCents: Number(row.amount_paid_cents ?? 0),
        payments: payments.map((p) => ({
          id: String(p.id),
          invoiceId: String(p.invoice_id),
          amountCents: Number(p.amount_cents ?? 0),
          method: String(p.method),
          status: String(p.status),
          reference: String(p.reference ?? ""),
          note: String(p.note ?? ""),
          paidAt: p.paid_at ? String(p.paid_at) : null,
          verifiedAt: p.verified_at ? String(p.verified_at) : null,
          createdAt: String(p.created_at),
        })),
        schedules: schedules.map((s) => ({
          id: String(s.id),
          quoteId: String(s.quote_id),
          sortOrder: Number(s.sort_order ?? 0),
          label: String(s.label),
          percentage: Number(s.percentage ?? 0),
          amountCents: Number(s.amount_cents ?? 0),
          dueLabel: String(s.due_label ?? ""),
          status: String(s.status),
          invoiceId: s.invoice_id ? String(s.invoice_id) : null,
          createdAt: String(s.created_at),
        })),
        acceptances: acceptances.map((a) => ({
          id: String(a.id),
          quoteId: String(a.quote_id),
          action: String(a.action),
          signerName: String(a.signer_name ?? ""),
          signerEmail: String(a.signer_email ?? ""),
          acceptedTerms: Boolean(a.accepted_terms),
          signatureDataUrl: a.signature_data_url
            ? String(a.signature_data_url)
            : null,
          revisionNote: String(a.revision_note ?? ""),
          snapshotHash: String(a.snapshot_hash ?? ""),
          createdAt: String(a.created_at),
        })),
      },
    },
    { status: 200 }
  );
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  await ensureSchema();
  const sql = getSql();

  await sql`
    DELETE FROM invoices
    WHERE id = ${id} AND user_id = ${userId}
  `;

  return NextResponse.json({ ok: true }, { status: 200 });
}
