import { ensureSchema, getSql } from "@/lib/db";
import { sanitizeCustomDomain } from "@/lib/security";

export type PortalHostResolution =
  | { kind: "platform"; ownerId: null; hostname: string }
  | { kind: "custom"; ownerId: string; hostname: string }
  | { kind: "rejected"; ownerId: null; hostname: string };

const PLATFORM_EXACT_HOSTS = new Set([
  "invoice.robqtech.co.za",
  "client.invoice.robqtech.co.za",
  "localhost",
  "127.0.0.1",
]);

function normalizeHost(rawHost: string | null): string {
  if (!rawHost) return "";
  return rawHost.split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
}

/**
 * Fail-closed host-header resolver for white-label public portals (/p/[token]).
 * Keeps 100% of Clerk authenticated routes on invoice.robqtech.co.za ($0 Clerk satellite cost).
 */
export async function resolvePortalHost(
  hostHeader: string | null
): Promise<PortalHostResolution> {
  const hostname = normalizeHost(hostHeader);
  if (!hostname) {
    return { kind: "rejected", ownerId: null, hostname };
  }

  if (
    PLATFORM_EXACT_HOSTS.has(hostname) ||
    hostname.endsWith(".vercel.app") ||
    hostname.endsWith(".workers.dev")
  ) {
    return { kind: "platform", ownerId: null, hostname };
  }

  const safeDomain = sanitizeCustomDomain(hostname);
  if (!safeDomain) {
    return { kind: "rejected", ownerId: null, hostname };
  }

  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT user_id
    FROM business_profiles
    WHERE LOWER(profile_json->>'customDomain') = ${safeDomain}
    LIMIT 1
  `;

  if (rows.length === 0) {
    return { kind: "rejected", ownerId: null, hostname: safeDomain };
  }

  return {
    kind: "custom",
    ownerId: String(rows[0].user_id),
    hostname: safeDomain,
  };
}
