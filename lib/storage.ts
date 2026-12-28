import { Invoice } from "@/types/invoice";
import { createBlankInvoice, todayISO } from "./invoice-utils";

const DRAFT_STORAGE_KEY = "robqtech_billing_draft_v1";
const BANNER_DISMISSED_KEY = "robqtech_billing_banner_dismissed_v1";

export function draftKeyForScope(scopeId?: string | null): string {
  const cleaned = (scopeId ?? "").trim();
  return cleaned ? `${DRAFT_STORAGE_KEY}_${cleaned}` : DRAFT_STORAGE_KEY;
}

export interface StorageAdapter {
  loadDraft(scopeId?: string | null): Promise<Invoice>;
  saveDraft(invoice: Invoice, scopeId?: string | null): Promise<void>;
  clearDraft(scopeId?: string | null): Promise<void>;
}

/**
 * LocalStorage implementation scoped per signed-in user (or guest key when
 * signed out) so switching accounts in the same browser never leaks another
 * account's invoice ID or client details across sessions.
 */
export const localStorageAdapter: StorageAdapter = {
  async loadDraft(scopeId?: string | null): Promise<Invoice> {
    if (typeof window === "undefined") {
      return createBlankInvoice("2026-01-15");
    }
    const key = draftKeyForScope(scopeId);
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return createBlankInvoice(todayISO());
      const parsed = JSON.parse(raw) as Partial<Invoice>;
      if (parsed?.sender?.name === "Cape Craft Digital (Pty) Ltd") {
        window.localStorage.removeItem(key);
        return createBlankInvoice(todayISO());
      }
      const fallback = createBlankInvoice(todayISO());
      return {
        ...fallback,
        ...parsed,
        sender: { ...fallback.sender, ...(parsed.sender ?? {}) },
        client: { ...fallback.client, ...(parsed.client ?? {}) },
        items:
          Array.isArray(parsed.items) && parsed.items.length > 0
            ? parsed.items
            : fallback.items,
      };
    } catch {
      return createBlankInvoice(todayISO());
    }
  },

  async saveDraft(invoice: Invoice, scopeId?: string | null): Promise<void> {
    if (typeof window === "undefined") return;
    const key = draftKeyForScope(scopeId);
    try {
      const payload: Invoice = {
        ...invoice,
        updatedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(key, JSON.stringify(payload));
    } catch {
      // Ignore quota errors (e.g. oversized base64 logo)
    }
  },

  async clearDraft(scopeId?: string | null): Promise<void> {
    if (typeof window === "undefined") return;
    const key = draftKeyForScope(scopeId);
    try {
      window.localStorage.removeItem(key);
    } catch {
      // No-op
    }
  },
};

export function isBannerDismissed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(BANNER_DISMISSED_KEY) === "true";
  } catch {
    return false;
  }
}

export function dismissBanner(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BANNER_DISMISSED_KEY, "true");
  } catch {
    // No-op
  }
}
