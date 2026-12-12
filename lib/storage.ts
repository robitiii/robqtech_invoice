import { Invoice } from "@/types/invoice";
import { createBlankInvoice, todayISO } from "./invoice-utils";

const DRAFT_STORAGE_KEY = "robqtech_billing_draft_v1";
const BANNER_DISMISSED_KEY = "robqtech_billing_banner_dismissed_v1";

export interface StorageAdapter {
  loadDraft(): Promise<Invoice>;
  saveDraft(invoice: Invoice): Promise<void>;
  clearDraft(): Promise<void>;
}

/**
 * LocalStorage implementation for zero-friction guest persistence.
 * Swap or compose with a FirestoreAdapter once user signs in.
 */
export const localStorageAdapter: StorageAdapter = {
  async loadDraft(): Promise<Invoice> {
    if (typeof window === "undefined") {
      return createBlankInvoice("2026-01-15");
    }
    try {
      const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return createBlankInvoice(todayISO());
      const parsed = JSON.parse(raw) as Partial<Invoice>;
      if (parsed?.sender?.name === "Cape Craft Digital (Pty) Ltd") {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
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

  async saveDraft(invoice: Invoice): Promise<void> {
    if (typeof window === "undefined") return;
    try {
      const payload: Invoice = {
        ...invoice,
        updatedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors (e.g. oversized base64 logo)
    }
  },

  async clearDraft(): Promise<void> {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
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
