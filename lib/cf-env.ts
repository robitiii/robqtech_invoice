import type { R2LikeBucket } from "@/lib/pdf-storage";

export interface CloudflareOptionalBindings {
  PDF_BUCKET?: R2LikeBucket;
  BROWSER?: unknown;
  [key: string]: unknown;
}

/**
 * Dynamically inspects Cloudflare Workers context via @opennextjs/cloudflare
 * without breaking Vercel/Node builds or bundling Cloudflare internals into client code.
 */
export async function getCloudflareBindings(): Promise<CloudflareOptionalBindings> {
  try {
    const mod = await import("@opennextjs/cloudflare");
    if (typeof mod.getCloudflareContext !== "function") return {};
    const ctx = await mod.getCloudflareContext({ async: true });
    return (ctx?.env as CloudflareOptionalBindings) ?? {};
  } catch {
    return {};
  }
}

/**
 * Reads an env variable from Cloudflare Workers bindings first, then falls back
 * cleanly to process.env (used on Vercel and local Node dev).
 */
export async function getRuntimeEnvVar(
  key: string
): Promise<string | undefined> {
  const env = await getCloudflareBindings();
  const cfVal = env[key];
  if (typeof cfVal === "string" && cfVal.length > 0) {
    return cfVal;
  }
  const nodeVal = process.env[key];
  return typeof nodeVal === "string" && nodeVal.length > 0
    ? nodeVal
    : undefined;
}
