import crypto from "node:crypto";

function sortValue(value: unknown): unknown {
  if (value === null || value === undefined) return null;
  if (typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(sortValue);

  const sorted: Record<string, unknown> = {};
  for (const key of Object.keys(value as Record<string, unknown>).sort()) {
    const v = (value as Record<string, unknown>)[key];
    if (v !== undefined) {
      sorted[key] = sortValue(v);
    }
  }
  return sorted;
}

/**
 * Produces deterministic, sorted-key canonical JSON for cryptographic hashing.
 */
export function canonicalizeJson(value: unknown): string {
  return JSON.stringify(sortValue(value));
}

/**
 * Computes a SHA-256 hex digest over the canonical JSON representation of a document.
 */
export function computeSnapshotHash(value: unknown): string {
  return crypto
    .createHash("sha256")
    .update(canonicalizeJson(value), "utf8")
    .digest("hex");
}
