import { calculateInvoiceTotals, formatCurrency, getDocumentHeading } from "./invoice-utils";
import { Invoice, LineItem } from "@/types/invoice";

export interface ParsedMessageResult {
  clientName?: string;
  clientEmail?: string;
  clientPhone?: string;
  clientVatNumber?: string;
  items: LineItem[];
}

/**
 * Extracts client contact details and line items from raw WhatsApp or email text.
 */
export function parseMessageToInvoiceData(rawText: string): ParsedMessageResult {
  const text = rawText.trim();
  if (!text) return { items: [] };

  // 1. Email
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const clientEmail = emailMatch?.[0];

  // 2. SA Phone (+27 or 0XX XXX XXXX)
  const phoneMatch = text.match(/(?:\+27|0)\s*\d{2}[\s-]?\d{3}[\s-]?\d{4}/);
  const clientPhone = phoneMatch?.[0]?.replace(/\s+/g, " ").trim();

  // 3. 10-digit SA VAT number (often starts with 4)
  const vatMatch = text.match(/(?:vat(?:\s*(?:no|number|#))?[:\s-]*)(\d{10})\b/i) ??
    text.match(/\b(4\d{9})\b/);
  const clientVatNumber = vatMatch?.[1];

  // 4. Line items: look for lines/clauses with R<amount> or $<amount> or @ <amount>
  const segments = text
    .split(/[\n;]+|,(?=\s*\d+\s*x\b)/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const items: LineItem[] = [];
  for (const seg of segments) {
    // Match amount like "R1,500.00", "R 1500", "ZAR 500", "@ 1200"
    const priceMatch = seg.match(
      /(?:(?:R|ZAR|\$|€|£)\s*|@\s*(?:R\s*)?)(\d[\d\s,]*(?:\.\d{1,2})?)\b/i
    );
    if (!priceMatch) continue;

    const rateNum = parseFloat(priceMatch[1].replace(/[\s,]/g, ""));
    if (!Number.isFinite(rateNum) || rateNum <= 0) continue;

    // Optional leading quantity like "2x " or "2 x " or "Qty 2"
    const qtyMatch = seg.match(/^\s*(?:-\s*)?(\d+(?:\.\d+)?)\s*(?:x|×)\s+/i);
    const quantity = qtyMatch ? parseFloat(qtyMatch[1]) : 1;

    // Clean description by stripping qty prefix, price suffix, and contact tokens
    let desc = seg
      .replace(/^\s*(?:-\s*)?\d+(?:\.\d+)?\s*(?:x|×)\s+/i, "")
      .replace(priceMatch[0], "")
      .replace(/\b(?:each|ea|per\s+unit|@)\b/gi, "")
      .replace(/^[\s:—–-]+|[\s:—–-]+$/g, "")
      .trim();

    // Strip any leading "invoice <Client> ..." phrase if it leaked into first segment
    desc = desc.replace(/^(?:please\s+)?(?:invoice|bill|quote)\s+[^—–:-]+[—–:-]\s*/i, "").trim();

    if (desc.length >= 2) {
      items.push({
        id: `item-${Date.now()}-${items.length}`,
        description: desc,
        quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
        unitRate: rateNum,
        taxable: true,
      });
    }
  }

  // 5. Client Name heuristics
  let clientName: string | undefined;
  const explicitClient =
    text.match(/(?:client|bill\s*to|customer|company)\s*[:\-]\s*([^\n,;]+)/i) ??
    text.match(/(?:invoice|bill|quote)\s+(?:to|for)\s+([A-Z][A-Za-z0-9\s&'().-]{2,40}?)(?=[,\n—–-]|$|\s+(?:at|for|with)\b)/i) ??
    text.match(/(?:invoice|bill|quote)\s+([A-Z][A-Za-z0-9\s&'().-]{2,40}?)(?=[,\n—–-]|$)/);

  if (explicitClient?.[1]) {
    clientName = explicitClient[1]
      .replace(emailMatch?.[0] ?? "", "")
      .replace(phoneMatch?.[0] ?? "", "")
      .trim();
  }

  return {
    clientName: clientName || undefined,
    clientEmail,
    clientPhone,
    clientVatNumber,
    items,
  };
}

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
