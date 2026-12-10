import {
  CurrencyCode,
  DocumentType,
  DueDatePreset,
  Invoice,
  InvoiceTotals,
} from "@/types/invoice";

export const CURRENCY_OPTIONS: {
  code: CurrencyCode;
  symbol: string;
  label: string;
}[] = [
  { code: "ZAR", symbol: "R", label: "ZAR (R)" },
  { code: "USD", symbol: "$", label: "USD ($)" },
  { code: "EUR", symbol: "€", label: "EUR (€)" },
  { code: "GBP", symbol: "£", label: "GBP (£)" },
];

export const ACCENT_SWATCHES: { name: string; hex: string }[] = [
  { name: "Deep Emerald", hex: "#065f46" },
  { name: "RobQTech Blue", hex: "#0284c7" },
  { name: "Midnight Navy", hex: "#0f172a" },
  { name: "Royal Indigo", hex: "#3730a3" },
  { name: "Teal Slate", hex: "#0f766e" },
  { name: "Burgundy", hex: "#881337" },
];

export const VAT_RATE = 0.15;
export const SARS_FULL_TAX_THRESHOLD = 5000;

export function getCurrencySymbol(currency: CurrencyCode): string {
  return CURRENCY_OPTIONS.find((c) => c.code === currency)?.symbol ?? "R";
}

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const symbol = getCurrencySymbol(currency);
  const absFormatted = Math.abs(safe).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return safe < 0 ? `-${symbol} ${absFormatted}` : `${symbol} ${absFormatted}`;
}

export function getDocumentHeading(
  documentType: DocumentType,
  vatRegistered: boolean
): string {
  if (documentType === "QUOTE") return "QUOTE";
  if (vatRegistered || documentType === "TAX_INVOICE") return "TAX INVOICE";
  return "INVOICE";
}

export function calculateInvoiceTotals(invoice: Invoice): InvoiceTotals {
  const subtotal = invoice.items.reduce((sum, item) => {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const rate = Math.max(0, Number(item.unitRate) || 0);
    return sum + qty * rate;
  }, 0);

  let discountAmount = 0;
  const rawDiscount = Math.max(0, Number(invoice.discountValue) || 0);
  if (invoice.discountType === "PERCENTAGE") {
    discountAmount = subtotal * (Math.min(100, rawDiscount) / 100);
  } else {
    discountAmount = Math.min(subtotal, rawDiscount);
  }

  const netSubtotal = Math.max(0, subtotal - discountAmount);

  // Proportionally apply discount to taxable items for accurate VAT calculation
  const taxableRaw = invoice.items.reduce((sum, item) => {
    if (!item.taxable) return sum;
    const qty = Math.max(0, Number(item.quantity) || 0);
    const rate = Math.max(0, Number(item.unitRate) || 0);
    return sum + qty * rate;
  }, 0);

  const taxableRatio = subtotal > 0 ? taxableRaw / subtotal : 0;
  const taxableNet = netSubtotal * taxableRatio;

  const vatAmount = invoice.vatRegistered ? taxableNet * VAT_RATE : 0;
  const total = netSubtotal + vatAmount;
  const amountPaid = Math.max(0, Number(invoice.amountPaid) || 0);
  const balanceDue = Math.max(0, total - amountPaid);

  const requiresFullTaxInvoiceDetails =
    invoice.vatRegistered && total > SARS_FULL_TAX_THRESHOLD;

  return {
    subtotal,
    discountAmount,
    netSubtotal,
    vatAmount,
    total,
    balanceDue,
    requiresFullTaxInvoiceDetails,
  };
}

export function incrementDocumentNumber(current: string): string {
  const trimmed = current.trim();
  if (!trimmed) return "INV-001";
  const match = trimmed.match(/^(.*?)(\d+)$/);
  if (!match) return `${trimmed}-2`;
  const [, prefix, digits] = match;
  const next = String(parseInt(digits, 10) + 1).padStart(digits.length, "0");
  return `${prefix}${next}`;
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function computeDueDate(
  issueDate: string,
  preset: DueDatePreset
): string {
  if (preset === "CUSTOM") return issueDate;
  const base = issueDate ? new Date(`${issueDate}T00:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) return todayISO();

  const daysMap: Record<Exclude<DueDatePreset, "CUSTOM">, number> = {
    ON_RECEIPT: 0,
    NET_7: 7,
    NET_14: 14,
    NET_30: 30,
  };

  base.setDate(base.getDate() + daysMap[preset]);
  return base.toISOString().slice(0, 10);
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return "—";
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString("en-ZA", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function createDefaultInvoice(issueDateOverride?: string): Invoice {
  const issue = issueDateOverride ?? "2026-01-15";
  return {
    id: "draft-default",
    documentType: "INVOICE",
    status: "DRAFT",
    documentNumber: "INV-001",
    poNumber: "PO-2026-084",
    issueDate: issue,
    dueDate: computeDueDate(issue, "NET_14"),
    dueDatePreset: "NET_14",
    currency: "ZAR",
    accentColor: "#065f46",
    vatRegistered: false,
    sender: {
      name: "Cape Craft Digital (Pty) Ltd",
      email: "accounts@capecraft.co.za",
      phone: "+27 21 555 0148",
      address: "42 Bree Street, Cape Town, 8001, South Africa",
      vatNumber: "4123456789",
      logoDataUrl: null,
      bankName: "First National Bank (FNB)",
      accountHolder: "Cape Craft Digital (Pty) Ltd",
      accountNumber: "6284 9102 334",
      branchCode: "250655",
      payShapId: "0825550148@fnb",
      showEftDetails: true,
    },
    client: {
      name: "Karoo Roasters Collective",
      email: "finance@karooroasters.co.za",
      phone: "+27 11 555 0192",
      address: "18 Jan Smuts Ave, Rosebank, Johannesburg, 2196",
      vatNumber: "",
    },
    items: [
      {
        id: "item-1",
        description: "E-Commerce Storefront Design & Next.js Build",
        quantity: 1,
        unitRate: 12500,
        taxable: true,
      },
      {
        id: "item-2",
        description: "Paystack & CourierGuy API Integration",
        quantity: 1,
        unitRate: 4500,
        taxable: true,
      },
      {
        id: "item-3",
        description: "Monthly Hosting & Technical Support Retainer",
        quantity: 2,
        unitRate: 1250,
        taxable: true,
      },
    ],
    discountType: "PERCENTAGE",
    discountValue: 0,
    amountPaid: 5000,
    notes:
      "Please make EFT payments to the account listed above and use the Invoice Number as your payment reference. Proof of payment can be sent to accounts@capecraft.co.za.",
    signatureText: "Authorized by Cape Craft Digital",
    payNowEnabled: false,
    payNowUrl: "",
    removeBranding: false,
    updatedAt: issue,
  };
}

export function createBlankInvoice(issueDateOverride?: string): Invoice {
  const issue = issueDateOverride ?? todayISO();
  return {
    id: "draft-default",
    documentType: "INVOICE",
    status: "DRAFT",
    documentNumber: "INV-001",
    poNumber: "",
    issueDate: issue,
    dueDate: computeDueDate(issue, "NET_14"),
    dueDatePreset: "NET_14",
    currency: "ZAR",
    accentColor: "#065f46",
    vatRegistered: false,
    sender: {
      name: "",
      email: "",
      phone: "",
      address: "",
      vatNumber: "",
      logoDataUrl: null,
      bankName: "",
      accountHolder: "",
      accountNumber: "",
      branchCode: "",
      payShapId: "",
      showEftDetails: true,
    },
    client: {
      name: "",
      email: "",
      phone: "",
      address: "",
      vatNumber: "",
    },
    items: [
      {
        id: "item-1",
        description: "",
        quantity: 1,
        unitRate: 0,
        taxable: true,
      },
    ],
    discountType: "PERCENTAGE",
    discountValue: 0,
    amountPaid: 0,
    notes:
      "Please use the Invoice Number as your EFT payment reference. Thank you for your business.",
    signatureText: "",
    payNowEnabled: false,
    payNowUrl: "",
    removeBranding: false,
    updatedAt: issue,
  };
}
