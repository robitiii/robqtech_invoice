/**
 * Clean storage abstraction for immutable issued PDFs and brand assets.
 * Phase 1 provides the interface + client-fallback adapter so Vercel remains unaffected.
 * Phase 5 wires R2PdfStorageAdapter to the Cloudflare R2 binding (`env.PDF_BUCKET`).
 */

export interface PdfStoragePutOptions {
  contentType?: string;
  cacheControl?: string;
  metadata?: Record<string, string>;
}

export interface PdfStorageAdapter {
  buildPdfObjectKey(userId: string, documentId: string, snapshotHash: string): string;
  hasPdf(key: string): Promise<boolean>;
  getPdfUrl(key: string): Promise<string | null>;
  putPdf(
    key: string,
    bytes: Uint8Array | ArrayBuffer,
    options?: PdfStoragePutOptions
  ): Promise<{ key: string; url: string | null }>;
}

export interface R2LikeObject {
  arrayBuffer(): Promise<ArrayBuffer>;
}

export interface R2LikeBucket {
  head(key: string): Promise<unknown | null>;
  get(key: string): Promise<R2LikeObject | null>;
  put(
    key: string,
    value: ArrayBuffer | Uint8Array,
    options?: {
      httpMetadata?: { contentType?: string; cacheControl?: string };
      customMetadata?: Record<string, string>;
    }
  ): Promise<unknown>;
}

export function buildPdfObjectKey(
  userId: string,
  documentId: string,
  snapshotHash: string
): string {
  const safeUser = userId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const safeDoc = documentId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const safeHash = snapshotHash.replace(/[^a-fA-F0-9]/g, "").slice(0, 16) || "v1";
  return `pdfs/${safeUser}/${safeDoc}/${safeHash}.pdf`;
}

/**
 * Default adapter while PDFs are still rendered on-demand in the browser (Vercel stage).
 */
export class ClientFallbackPdfStorageAdapter implements PdfStorageAdapter {
  buildPdfObjectKey = buildPdfObjectKey;

  async hasPdf(): Promise<boolean> {
    return false;
  }

  async getPdfUrl(): Promise<string | null> {
    return null;
  }

  async putPdf(key: string): Promise<{ key: string; url: string | null }> {
    return { key, url: null };
  }
}

/**
 * Cloudflare R2 adapter (used in Phase 5 once the R2 binding is provisioned).
 */
export class R2PdfStorageAdapter implements PdfStorageAdapter {
  constructor(
    private readonly bucket: R2LikeBucket,
    private readonly publicBaseUrl?: string
  ) {}

  buildPdfObjectKey = buildPdfObjectKey;

  async hasPdf(key: string): Promise<boolean> {
    const head = await this.bucket.head(key);
    return head !== null;
  }

  async getPdfUrl(key: string): Promise<string | null> {
    if (this.publicBaseUrl) {
      return `${this.publicBaseUrl.replace(/\/+$/, "")}/${key}`;
    }
    return `/api/pdfs/${encodeURIComponent(key)}`;
  }

  async putPdf(
    key: string,
    bytes: Uint8Array | ArrayBuffer,
    options?: PdfStoragePutOptions
  ): Promise<{ key: string; url: string | null }> {
    await this.bucket.put(key, bytes, {
      httpMetadata: {
        contentType: options?.contentType ?? "application/pdf",
        cacheControl:
          options?.cacheControl ?? "public, max-age=31536000, immutable",
      },
      customMetadata: options?.metadata,
    });
    const url = await this.getPdfUrl(key);
    return { key, url };
  }
}
