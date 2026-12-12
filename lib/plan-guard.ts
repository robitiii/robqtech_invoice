import { Invoice, UserEntitlements } from "@/types/invoice";

/**
 * Enforces current subscription tier entitlements on an Invoice document
 * at render time and before persistence, without mutating stored profile data.
 */
export function applyEntitlementsToInvoice(
  invoice: Invoice,
  entitlements: UserEntitlements | null | undefined
): Invoice {
  const isPro = entitlements?.plan === "PRO";
  const canRemoveBranding = Boolean(entitlements?.canRemoveBranding);
  const canEmbedPayNow = Boolean(entitlements?.canEmbedPayNow);

  return {
    ...invoice,
    sender: {
      ...invoice.sender,
      logoDataUrl: isPro ? invoice.sender.logoDataUrl ?? null : null,
    },
    removeBranding: canRemoveBranding ? Boolean(invoice.removeBranding) : false,
    payNowEnabled: canEmbedPayNow ? Boolean(invoice.payNowEnabled) : false,
  };
}
