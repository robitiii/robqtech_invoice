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
export const SARS_FULL_TAX_THRESHOLD_CENTS = 500000;

export function randsToCents(amount: number): number {
  const safe = Number(amount);
  if (!Number.isFinite(safe)) return 0;
  return Math.round(safe * 100);
}

export function centsToRands(cents: number): number {
  const safe = Number.isFinite(cents) ? Math.round(cents) : 0;
  return safe / 100;
}

export function calculateLineTotalCents(
  quantity: number,
  unitRate: number
): number {
  const safeQty = Math.max(0, Number(quantity) || 0);
  const unitCents = Math.max(0, randsToCents(Number(unitRate) || 0));
  return Math.round(safeQty * unitCents);
}

/**
 * Splits an integer-cent total by percentages so the parts ALWAYS sum
 * exactly to totalCents (zero off-by-1-cent rounding drift).
 */
export function splitTotalByPercentages(
  totalCents: number,
  percentages: number[]
): number[] {
  const safeTotal = Math.max(0, Math.round(totalCents));
  if (!Array.isArray(percentages) || percentages.length === 0) {
    throw new Error("At least one milestone percentage is required.");
  }
  const normalized = percentages.map((p) => Number(p));
  if (normalized.some((p) => !Number.isFinite(p) || p <= 0)) {
    throw new Error("Milestone percentages must be positive numbers.");
  }
  const pctSum = normalized.reduce((acc, p) => acc + p, 0);
  if (Math.abs(pctSum - 100) > 0.01) {
    throw new Error(`Milestone percentages must sum to 100 (got ${pctSum}).`);
  }

  const parts: number[] = [];
  let allocated = 0;
  for (let i = 0; i < normalized.length; i++) {
    if (i === normalized.length - 1) {
      parts.push(safeTotal - allocated);
    } else {
      const share = Math.round((safeTotal * normalized[i]) / 100);
      parts.push(share);
      allocated += share;
    }
  }
  return parts;
}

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
  if (documentType === "QUOTE") return "QUOTATION";
  if (documentType === "CREDIT_NOTE") return "CREDIT NOTE";
  if (vatRegistered || documentType === "TAX_INVOICE") return "TAX INVOICE";
  return "INVOICE";
}

export function calculateInvoiceTotalsCents(invoice: Invoice): {
  subtotalCents: number;
  discountCents: number;
  netSubtotalCents: number;
  vatCents: number;
  totalCents: number;
  amountPaidCents: number;
  balanceDueCents: number;
  requiresFullTaxInvoiceDetails: boolean;
} {
  const subtotalCents = invoice.items.reduce(
    (sum, item) => sum + calculateLineTotalCents(item.quantity, item.unitRate),
    0
  );

  let discountCents = 0;
  const rawDiscount = Math.max(0, Number(invoice.discountValue) || 0);
  if (invoice.discountType === "PERCENTAGE") {
    // Integer basis points (1% = 100 bps) for deterministic integer rounding
    const clampedBps = Math.min(10000, Math.round(rawDiscount * 100));
    discountCents = Math.round((subtotalCents * clampedBps) / 10000);
  } else {
    discountCents = Math.min(subtotalCents, randsToCents(rawDiscount));
  }

  const netSubtotalCents = Math.max(0, subtotalCents - discountCents);

  // Proportionally apply discount to taxable items in integer cents
  const taxableRawCents = invoice.items.reduce((sum, item) => {
    if (!item.taxable) return sum;
    return sum + calculateLineTotalCents(item.quantity, item.unitRate);
  }, 0);

  const taxableNetCents =
    subtotalCents > 0
      ? Math.round((netSubtotalCents * taxableRawCents) / subtotalCents)
      : 0;

  const vatCents = invoice.vatRegistered
    ? Math.round((taxableNetCents * 15) / 100)
    : 0;

  const totalCents = netSubtotalCents + vatCents;
  const amountPaidCents = Math.max(
    0,
    randsToCents(Number(invoice.amountPaid) || 0)
  );
  const balanceDueCents = Math.max(0, totalCents - amountPaidCents);

  const requiresFullTaxInvoiceDetails =
    invoice.vatRegistered && totalCents > SARS_FULL_TAX_THRESHOLD_CENTS;

  return {
    subtotalCents,
    discountCents,
    netSubtotalCents,
    vatCents,
    totalCents,
    amountPaidCents,
    balanceDueCents,
    requiresFullTaxInvoiceDetails,
  };
}

export function calculateInvoiceTotals(invoice: Invoice): InvoiceTotals {
  const c = calculateInvoiceTotalsCents(invoice);
  return {
    subtotal: centsToRands(c.subtotalCents),
    discountAmount: centsToRands(c.discountCents),
    netSubtotal: centsToRands(c.netSubtotalCents),
    vatAmount: centsToRands(c.vatCents),
    total: centsToRands(c.totalCents),
    balanceDue: centsToRands(c.balanceDueCents),
    ...c,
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
    templateKey: "clean",
    editorMode: "quick",
    updatedAt: issue,
  };
}

export function createBlankInvoice(issueDateOverride?: string): Invoice {
  const issue = issueDateOverride ?? todayISO();
  return {
    id: "draft-default",
    documentType: "INVOICE",
    status: "DRAFT",
    documentNumber: "DRAFT",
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
    templateKey: "clean",
    editorMode: "quick",
    updatedAt: issue,
  };
}
