import { connection, NextRequest, NextResponse } from "next/server";
import { getCloudflareBindings } from "@/lib/cf-env";
import { ensureSchema, getSql } from "@/lib/db";
import { R2PdfStorageAdapter, buildPdfObjectKey } from "@/lib/pdf-storage";

/**
 * Immutable server-side PDF cache endpoint.
 * - On Cloudflare with R2 binding (`PDF_BUCKET`): streams cached PDF ($0 egress).
 * - On Vercel or Cloudflare Free without R2/Browser bindings: returns 501 JSON so
 *   clients seamlessly fall back to browser A4 PDF export with zero Worker bloat.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await connection();
  const { id } = await context.params;

  if (!id || !/^[a-zA-Z0-9_-]{4,64}$/.test(id)) {
    return NextResponse.json({ error: "Invalid document ID" }, { status: 400 });
  }

  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT user_id, document_number, snapshot_hash, cached_pdf_key
    FROM invoices
    WHERE id = ${id}
    LIMIT 1
  `;

  if (rows.length === 0) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  const row = rows[0];
  const bindings = await getCloudflareBindings();
  const bucket = bindings.PDF_BUCKET;

  if (!bucket) {
    return NextResponse.json(
      {
        fallback: "client",
        message:
          "Server PDF rendering is not enabled on this host; use browser A4 PDF export.",
      },
      { status: 501 }
    );
  }

  const hash = String(row.snapshot_hash ?? "v1");
  const objectKey = row.cached_pdf_key
    ? String(row.cached_pdf_key)
    : buildPdfObjectKey(String(row.user_id), id, hash);

  const adapter = new R2PdfStorageAdapter(bucket);
  const exists = await adapter.hasPdf(objectKey);
  if (!exists) {
    return NextResponse.json(
      {
        fallback: "client",
        cache: "MISS",
        key: objectKey,
        message:
          "No cached server PDF yet; enable Cloudflare Browser Rendering to generate server-side PDFs or use browser A4 PDF export.",
      },
      { status: 501 }
    );
  }

  const obj = await bucket.get(objectKey);
  if (!obj) {
    return NextResponse.json(
      { fallback: "client", cache: "MISS" },
      { status: 501 }
    );
  }

  const bytes = await obj.arrayBuffer();
  const safeName = String(row.document_number ?? id).replace(/[^\w-]/g, "_");

  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${safeName}.pdf"`,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-PDF-Cache": "HIT",
    },
  });
}
