import { ensureSchema, getSql } from "@/lib/db";
import { validateLogoDataUrl } from "@/lib/security";
import { BusinessProfile, Invoice } from "@/types/invoice";

/**
 * Removes inline base64 logo data URLs before persisting an invoice JSONB row
 * so Neon storage stays 10x-30x smaller. The logo is stored once in
 * `business_profiles` and hydrated dynamically when reading or rendering.
 */
export function stripInlineLogo(invoice: Invoice): Invoice {
  const logo = invoice.sender?.logoDataUrl;
  if (typeof logo === "string" && logo.startsWith("data:image/")) {
    return {
      ...invoice,
      sender: {
        ...invoice.sender,
        logoDataUrl: null,
      },
    };
  }
  return invoice;
}

/**
 * Restores the business profile logo onto an invoice payload when it has no
 * inline logoDataUrl (legacy invoices with inline logos keep theirs untouched).
 */
export function hydrateInvoiceLogo(
  invoice: Invoice,
  profileLogoDataUrl: string | null | undefined
): Invoice {
  if (invoice.sender?.logoDataUrl || !profileLogoDataUrl) {
    return invoice;
  }
  return {
    ...invoice,
    sender: {
      ...invoice.sender,
      logoDataUrl: profileLogoDataUrl,
    },
  };
}

/**
 * Ensures a Pro user's uploaded base64 logo is saved once inside
 * `business_profiles` when they submit an invoice containing a logoDataUrl.
 */
export async function syncProfileLogoIfPresent(
  userId: string,
  rawLogoDataUrl: string | null | undefined,
  canUseLogo: boolean
): Promise<string | null> {
  if (!canUseLogo || typeof rawLogoDataUrl !== "string") return null;
  if (!rawLogoDataUrl.startsWith("data:image/")) return rawLogoDataUrl || null;

  const check = validateLogoDataUrl(rawLogoDataUrl);
  if (!check.ok || !check.value) return null;

  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT profile_json
    FROM business_profiles
    WHERE user_id = ${userId}
    LIMIT 1
  `;

  if (rows.length > 0) {
    const existing = rows[0].profile_json as BusinessProfile;
    if (existing.logoDataUrl === check.value) {
      return check.value;
    }
    const updated: BusinessProfile = {
      ...existing,
      logoDataUrl: check.value,
    };
    await sql`
      UPDATE business_profiles
      SET profile_json = ${JSON.stringify(updated)}::jsonb,
          updated_at = NOW()
      WHERE user_id = ${userId}
    `;
  }

  return check.value;
}
