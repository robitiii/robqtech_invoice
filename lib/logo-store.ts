import { ensureSchema, getSql } from "@/lib/db";
import { validateLogoDataUrl } from "@/lib/security";
import { BusinessProfile, Invoice } from "@/types/invoice";

/**
 * 16-byte sentinel marker stored in `invoices.payload_json` and
 * `invoices.snapshot_json` when a business logo lives in `business_profiles`.
 * Keeps Free-tier invoices (`null`) distinct from Pro invoices that should
 * hydrate the user's current logo at read time.
 */
export const PROFILE_LOGO_MARKER = "__PROFILE_LOGO__";

/**
 * Replaces inline base64 logo data URLs with `PROFILE_LOGO_MARKER` before
 * persisting an invoice or snapshot JSONB row so Neon storage stays compact.
 * Leaves `null`, empty strings, and non-data URLs untouched.
 */
export function stripInlineLogo(invoice: Invoice): Invoice {
  const logo = invoice.sender?.logoDataUrl;
  if (logo === PROFILE_LOGO_MARKER) {
    return invoice;
  }
  if (typeof logo === "string" && logo.startsWith("data:image/")) {
    return {
      ...invoice,
      sender: {
        ...invoice.sender,
        logoDataUrl: PROFILE_LOGO_MARKER,
      },
    };
  }
  if (!logo) {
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
 * Restores the business profile logo onto an invoice ONLY when its stored
 * marker equals `PROFILE_LOGO_MARKER`. Free-tier invoices (`null`) stay
 * `null`, and legacy inline `data:image/...` or `https://...` logos stay intact.
 */
export function hydrateInvoiceLogo(
  invoice: Invoice,
  profileLogoDataUrl: string | null | undefined
): Invoice {
  const logo = invoice.sender?.logoDataUrl;
  if (logo === PROFILE_LOGO_MARKER) {
    return {
      ...invoice,
      sender: {
        ...invoice.sender,
        logoDataUrl:
          profileLogoDataUrl && profileLogoDataUrl !== PROFILE_LOGO_MARKER
            ? profileLogoDataUrl
            : null,
      },
    };
  }
  return invoice;
}

/**
 * Fetches the user's current business logo data URL from `business_profiles`.
 */
export async function getProfileLogo(userId: string): Promise<string | null> {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT profile_json->>'logoDataUrl' AS logo
    FROM business_profiles
    WHERE user_id = ${userId}
    LIMIT 1
  `;
  const raw = rows[0]?.logo ? String(rows[0].logo) : "";
  if (!raw || raw === PROFILE_LOGO_MARKER) return null;
  return raw;
}

/**
 * Ensures a Pro user's uploaded base64 logo is saved once inside
 * `business_profiles` when they submit an invoice containing a `data:image/`
 * logo. Creates the `business_profiles` row if it does not exist yet so the
 * logo is never lost.
 */
export async function syncProfileLogoIfPresent(
  userId: string,
  sender: Invoice["sender"],
  canUseLogo: boolean
): Promise<string | null> {
  const rawLogo = sender?.logoDataUrl;
  if (!canUseLogo || typeof rawLogo !== "string") return null;
  if (rawLogo === PROFILE_LOGO_MARKER) {
    return getProfileLogo(userId);
  }
  if (!rawLogo.startsWith("data:image/")) {
    return rawLogo || null;
  }

  const check = validateLogoDataUrl(rawLogo);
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
  } else {
    const newProfile: BusinessProfile = {
      name: (sender.name ?? "").slice(0, 160),
      email: (sender.email ?? "").slice(0, 160),
      phone: (sender.phone ?? "").slice(0, 40),
      address: (sender.address ?? "").slice(0, 300),
      vatNumber: (sender.vatNumber ?? "").slice(0, 30),
      bankName: (sender.bankName ?? "").slice(0, 100),
      accountHolder: (sender.accountHolder ?? "").slice(0, 160),
      accountNumber: (sender.accountNumber ?? "").slice(0, 50),
      branchCode: (sender.branchCode ?? "").slice(0, 30),
      payShapId: (sender.payShapId ?? "").slice(0, 100),
      showEftDetails: Boolean(sender.showEftDetails),
      customDomain: sender.customDomain,
      logoDataUrl: check.value,
    };
    await sql`
      INSERT INTO business_profiles (user_id, profile_json, updated_at)
      VALUES (${userId}, ${JSON.stringify(newProfile)}::jsonb, NOW())
      ON CONFLICT (user_id) DO NOTHING
    `;
  }

  return check.value;
}
