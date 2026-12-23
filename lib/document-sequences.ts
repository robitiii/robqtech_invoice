import { ensureSchema, getSql } from "@/lib/db";

export type SequenceDocKind = "QUOTE" | "INVOICE" | "CREDIT_NOTE";

const PREFIX_MAP: Record<SequenceDocKind, string> = {
  QUOTE: "Q",
  INVOICE: "INV",
  CREDIT_NOTE: "CN",
};

/**
 * Atomically allocates the next gap-free sequential document number
 * for a user, document kind, and year (e.g. INV-2026-0001).
 * Call ONLY when issuing/converting a document, never when opening a draft.
 */
export async function nextDocumentNumber(
  userId: string,
  docKind: SequenceDocKind,
  year?: number
): Promise<string> {
  await ensureSchema();
  const sql = getSql();
  const seqYear = year ?? new Date().getUTCFullYear();

  const rows = await sql`
    INSERT INTO document_sequences (user_id, doc_kind, seq_year, last_value, updated_at)
    VALUES (${userId}, ${docKind}, ${seqYear}, 1, NOW())
    ON CONFLICT (user_id, doc_kind, seq_year)
    DO UPDATE SET
      last_value = document_sequences.last_value + 1,
      updated_at = NOW()
    RETURNING last_value
  `;

  const value = Number(rows[0]?.last_value ?? 1);
  const prefix = PREFIX_MAP[docKind];
  return `${prefix}-${seqYear}-${String(value).padStart(4, "0")}`;
}

export function sequenceKindForDocumentType(
  documentType: string
): SequenceDocKind {
  if (documentType === "QUOTE") return "QUOTE";
  if (documentType === "CREDIT_NOTE") return "CREDIT_NOTE";
  return "INVOICE";
}
