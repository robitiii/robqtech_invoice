import { calculateInvoiceTotals, formatCurrency, getDocumentHeading } from "./invoice-utils";
import { Invoice } from "@/types/invoice";

export function buildWhatsAppPlainText(
  invoice: Invoice,
  hostedUrl?: string | null
): string {
  const totals = calculateInvoiceTotals(invoice);
  const heading = getDocumentHeading(invoice.documentType, invoice.vatRegistered);
  const amountDue = formatCurrency(totals.balanceDue, invoice.currency);
  const senderName = invoice.sender.name || "RobQTech Billing";
  const clientGreeting = invoice.client.name ? `Hi ${invoice.client.name},` : "Hi,";

  const lines = [
    clientGreeting,
    `Here is your ${heading} *#${invoice.documentNumber}* from *${senderName}* for *${amountDue}*.`,
  ];

  if (hostedUrl) {
    lines.push(
      invoice.documentType === "QUOTE"
        ? `View & Approve Quote online: ${hostedUrl}`
        : `View & Pay online: ${hostedUrl}`
    );
  } else if (invoice.payNowEnabled && invoice.payNowUrl) {
    lines.push(`Pay online: ${invoice.payNowUrl}`);
  }

  if (
    invoice.sender.showEftDetails &&
    invoice.sender.bankName &&
    invoice.sender.accountNumber
  ) {
    lines.push(
      `EFT: ${invoice.sender.bankName} | Acc: ${invoice.sender.accountNumber} | Branch: ${invoice.sender.branchCode || "—"} | Ref: ${invoice.documentNumber}`
    );
  }
  if (invoice.sender.payShapId) {
    lines.push(`PayShap: ${invoice.sender.payShapId}`);
  }

  return lines.join("\n\n");
}

/**
 * Builds a clean WhatsApp wa.me share URL with invoice summary & hosted link.
 */
export function buildWhatsAppShareUrl(
  invoice: Invoice,
  hostedUrl?: string | null
): string {
  const message = encodeURIComponent(
    buildWhatsAppPlainText(invoice, hostedUrl)
  );

  // Normalize SA phone number if provided (082... -> 2782...)
  const rawPhone = (invoice.client.phone || "").replace(/[^\d+]/g, "");
  let waPhone = "";
  if (rawPhone.startsWith("+")) {
    waPhone = rawPhone.slice(1);
  } else if (rawPhone.startsWith("0") && rawPhone.length === 10) {
    waPhone = `27${rawPhone.slice(1)}`;
  } else if (rawPhone.length >= 10) {
    waPhone = rawPhone;
  }

  return waPhone
    ? `https://wa.me/${waPhone}?text=${message}`
    : `https://wa.me/?text=${message}`;
}
