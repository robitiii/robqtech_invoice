import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { nextDocumentNumber } from "@/lib/document-sequences";
import { calculateInvoiceTotalsCents } from "@/lib/invoice-utils";
import {
  getProfileLogo,
  hydrateInvoiceLogo,
  stripInlineLogo,
} from "@/lib/logo-store";
import { computeSnapshotHash } from "@/lib/snapshots";
import { Invoice } from "@/types/invoice";

/**
 * Issues an immutable Credit Note (CN-YYYY-####) referencing an issued invoice
 * and marks the original invoice as CREDITED (without mutating its line items).
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as { reason?: string };
  const reason = (body.reason ?? "Full credit adjustment").trim().slice(0, 500);

  await ensureSchema();
  const sql = getSql();

  const rows = await sql`
    SELECT id, user_id, document_number, document_type, status, payload_json, issued_at
    FROM invoices
    WHERE id = ${id} AND user_id = ${userId}
    LIMIT 1
  `;

  if (rows.length === 0) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const row = rows[0];
  if (String(row.document_type) === "QUOTE" || String(row.document_type) === "CREDIT_NOTE") {
    return NextResponse.json(
      { error: "Credit notes can only be issued against invoices." },
      { status: 400 }
    );
  }
  if (String(row.status) === "CREDITED") {
    return NextResponse.json(
      { error: "This invoice has already been credited." },
      { status: 409 }
    );
  }

  const original = row.payload_json as Invoice;
  const origDocNumber = String(row.document_number);
  const cnNumber = await nextDocumentNumber(userId, "CREDIT_NOTE");
  const cnId = `cn_${crypto.randomUUID()}`;
  const nowIso = new Date().toISOString();
  const issueDate = nowIso.slice(0, 10);

  const creditNote: Invoice = stripInlineLogo({
    ...original,
    id: cnId,
    documentType: "CREDIT_NOTE",
    status: "CREDITED",
    documentNumber: cnNumber,
    issueDate,
    dueDate: issueDate,
    dueDatePreset: "ON_RECEIPT",
    amountPaid: 0,
    payNowEnabled: false,
    payNowUrl: "",
    creditForInvoiceId: origDocNumber,
    creditReason: reason,
    issuedAt: nowIso,
    updatedAt: nowIso,
  });

  const totalsCents = calculateInvoiceTotalsCents(creditNote);
  const snapshotHash = computeSnapshotHash(creditNote);
  creditNote.snapshotHash = snapshotHash;
  const cachedPdfKey = `pdf/${userId}/${cnId}/${snapshotHash.slice(0, 12)}.pdf`;

  const updatedOriginal: Invoice = {
    ...original,
    status: "CREDITED",
    updatedAt: nowIso,
  };

  await sql.transaction((tx) => [
    tx`
      INSERT INTO invoices (
        id, user_id, document_number, document_type, status,
        client_name, client_email, currency, total_cents,
        payload_json, due_date, issued_at, snapshot_hash, snapshot_json,
        cached_pdf_key, credit_for_invoice_id, template_key, updated_at
      )
      VALUES (
        ${cnId},
        ${userId},
        ${cnNumber},
        'CREDIT_NOTE',
        'CREDITED',
        ${creditNote.client.name || ""},
        ${creditNote.client.email || ""},
        ${creditNote.currency},
        ${totalsCents.totalCents},
        ${JSON.stringify(creditNote)}::jsonb,
        ${issueDate}::date,
        ${nowIso}::timestamptz,
        ${snapshotHash},
        ${JSON.stringify(creditNote)}::jsonb,
        ${cachedPdfKey},
        ${origDocNumber},
        ${creditNote.templateKey ?? "clean"},
        NOW()
      )
    `,
    tx`
      UPDATE invoices
      SET status = 'CREDITED',
          payload_json = ${JSON.stringify(updatedOriginal)}::jsonb,
          updated_at = NOW()
      WHERE id = ${id} AND user_id = ${userId}
    `,
  ]);

  const profileLogo = await getProfileLogo(userId);

  return NextResponse.json(
    {
      ok: true,
      creditNote: hydrateInvoiceLogo(creditNote, profileLogo),
      creditNoteId: cnId,
      documentNumber: cnNumber,
    },
    { status: 201 }
  );
}
