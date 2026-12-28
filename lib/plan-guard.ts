import { Invoice, UserEntitlements } from "@/types/invoice";

/**
 * Enforces current subscription tier entitlements on an Invoice document
 * at render time and before persistence, without mutating stored profile data.
 */
export function applyEntitlementsToInvoice(
  invoice: Invoice,
  entitlements: UserEntitlements | null | undefined
): Invoice {
  const isPro =
    entitlements?.plan === "PRO" || Boolean(entitlements?.isAdmin);
  const canRemoveBranding = Boolean(
    entitlements?.canRemoveBranding || entitlements?.isAdmin
  );
  const canEmbedPayNow = Boolean(
    entitlements?.canEmbedPayNow || entitlements?.isAdmin
  );

  return {
    ...invoice,
    sender: {
      ...invoice.sender,
      logoDataUrl: isPro ? invoice.sender.logoDataUrl ?? null : null,
    },
    removeBranding: canRemoveBranding,
    payNowEnabled: canEmbedPayNow ? Boolean(invoice.payNowEnabled) : false,
  };
}
