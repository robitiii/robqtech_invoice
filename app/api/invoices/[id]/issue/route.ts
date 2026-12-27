import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import {
  nextDocumentNumber,
  sequenceKindForDocumentType,
} from "@/lib/document-sequences";
import { calculateInvoiceTotalsCents } from "@/lib/invoice-utils";
import {
  getProfileLogo,
  hydrateInvoiceLogo,
  stripInlineLogo,
  syncProfileLogoIfPresent,
} from "@/lib/logo-store";
import { computeSnapshotHash } from "@/lib/snapshots";
import { Invoice } from "@/types/invoice";

/**
 * Atomically issues and locks a saved draft document.
 * Assigns a gap-free sequential number (Q-YYYY-####, INV-YYYY-####, CN-YYYY-####),
 * computes a canonical SHA-256 snapshot hash, and prevents future mutation.
 */
export async function POST(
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
    SELECT id, user_id, document_number, document_type, status,
           payload_json, issued_at, snapshot_hash, template_key
    FROM invoices
    WHERE id = ${id} AND user_id = ${userId}
    LIMIT 1
  `;

  if (rows.length === 0) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  const row = rows[0];
  if (row.issued_at) {
    const existing = row.payload_json as Invoice;
    return NextResponse.json(
      {
        ok: true,
        alreadyIssued: true,
        invoice: {
          ...existing,
          issuedAt: String(row.issued_at),
          snapshotHash: row.snapshot_hash ? String(row.snapshot_hash) : null,
        },
        documentNumber: String(row.document_number),
        snapshotHash: row.snapshot_hash ? String(row.snapshot_hash) : null,
      },
      { status: 200 }
    );
  }

  const draft = row.payload_json as Invoice;
  const docKind = sequenceKindForDocumentType(String(row.document_type));
  const seqNumber = await nextDocumentNumber(userId, docKind);
  const nowIso = new Date().toISOString();

  const syncedLogo = await syncProfileLogoIfPresent(
    userId,
    draft.sender,
    Boolean(draft.sender?.logoDataUrl?.startsWith("data:image/"))
  );

  const issuedInvoice: Invoice = stripInlineLogo({
    ...draft,
    documentNumber: seqNumber,
    status: draft.status === "DRAFT" ? "SENT" : draft.status,
    issuedAt: nowIso,
    updatedAt: nowIso,
  });

  const totalsCents = calculateInvoiceTotalsCents(issuedInvoice);
  const snapshotHash = computeSnapshotHash(issuedInvoice);
  issuedInvoice.snapshotHash = snapshotHash;
  const cachedPdfKey = `pdf/${userId}/${id}/${snapshotHash.slice(0, 12)}.pdf`;

  const locked = await sql`
    UPDATE invoices
    SET
      document_number = ${seqNumber},
      status = ${issuedInvoice.status},
      total_cents = ${totalsCents.totalCents},
      issued_at = ${nowIso}::timestamptz,
      snapshot_hash = ${snapshotHash},
      snapshot_json = ${JSON.stringify(issuedInvoice)}::jsonb,
      cached_pdf_key = ${cachedPdfKey},
      payload_json = ${JSON.stringify(issuedInvoice)}::jsonb,
      updated_at = NOW()
    WHERE id = ${id} AND user_id = ${userId} AND issued_at IS NULL
    RETURNING id
  `;

  if (locked.length === 0) {
    return NextResponse.json(
      { error: "Document was already issued concurrently." },
      { status: 409 }
    );
  }

  const responseLogo = syncedLogo ?? (await getProfileLogo(userId));

  return NextResponse.json(
    {
      ok: true,
      invoice: hydrateInvoiceLogo(issuedInvoice, responseLogo),
      documentNumber: seqNumber,
      snapshotHash,
      cachedPdfKey,
    },
    { status: 200 }
  );
}
