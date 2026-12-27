import {
  calculateLineTotalCents,
  formatDisplayDate,
  getCurrencySymbol,
  getDocumentHeading,
} from "@/lib/invoice-utils";
import {
  CurrencyCode,
  DocumentStatus,
  Invoice,
  InvoiceTotals,
  PaymentSummaryBlock,
  TemplateKey,
} from "@/types/invoice";

export type { TemplateKey };

export type SampleDocType = "QUOTE" | "DEPOSIT_INVOICE" | "TAX_INVOICE";

export interface TemplatePreviewOptions {
  template: TemplateKey;
  accentColor: string;
  docType: SampleDocType;
  showVat: boolean;
  showPoNumber: boolean;
  showBanking: boolean;
  showPaymentSummary: boolean;
}

export interface TemplateMeta {
  key: TemplateKey;
  name: string;
  tagline: string;
}

export const TEMPLATE_LIST: TemplateMeta[] = [
  {
    key: "compact",
    name: "Compact",
    tagline: "Tight single-page fit for contractors and trades",
  },
  {
    key: "clean",
    name: "Clean",
    tagline: "Airy whitespace and crisp editorial rules",
  },
  {
    key: "executive",
    name: "Executive",
    tagline: "Dark corporate header with structured metadata",
  },
  {
    key: "bold",
    name: "Bold",
    tagline: "Accent rail and high-contrast total callout",
  },
];

export const CURATED_ACCENTS: { name: string; hex: string }[] = [
  { name: "Deep Emerald", hex: "#065f46" },
  { name: "RobQTech Blue", hex: "#1a73e8" },
  { name: "Obsidian Slate", hex: "#0f172a" },
  { name: "Cape Teal", hex: "#0f766e" },
  { name: "Karoo Burgundy", hex: "#881337" },
];

export interface SampleLineItem {
  id: string;
  description: string;
  qty: number;
  unitPriceCents: number;
}

export const SAMPLE_SELLER = {
  name: "Highveld Solar & Electrical (Pty) Ltd",
  address: "14 Rivonia Road, Sandton, 2196",
  email: "billing@highveldsolar.co.za",
  phone: "+27 11 555 0184",
  vatNumber: "4820193746",
  bankName: "First National Bank (FNB)",
  accountHolder: "Highveld Solar & Electrical",
  accountNumber: "6284 9102 441",
  branchCode: "250655",
  payShapId: "0825550184@fnb",
};

export const SAMPLE_CLIENT = {
  name: "Kloof Property Group (Pty) Ltd",
  address: "28 Kloof Street, Gardens, Cape Town, 8001",
  email: "accounts@kloofproperty.co.za",
  vatNumber: "4510293847",
};

export const SAMPLE_ITEMS: SampleLineItem[] = [
  {
    id: "li-1",
    description: "8kW Hybrid Inverter Supply & Installation",
    qty: 1,
    unitPriceCents: 1850000,
  },
  {
    id: "li-2",
    description: "DB Board Upgrade & Electrical CoC Inspection",
    qty: 1,
    unitPriceCents: 420000,
  },
  {
    id: "li-3",
    description: "Site Commissioning & Client Handover",
    qty: 1,
    unitPriceCents: 180000,
  },
];

export interface ComputedSampleTotals {
  heading: string;
  docNumber: string;
  issueDate: string;
  dueLabel: string;
  dueDate: string;
  poNumber: string;
  subtotalCents: number;
  vatCents: number;
  contractTotalCents: number;
  depositPaidOrPrevCents: number;
  amountDueCents: number;
  remainingUnbilledCents: number;
}

/**
 * Formats integer ZAR cents with space thousands separator: "R 24 500.00"
 */
export function formatZarCents(cents: number): string {
  const safe = Number.isFinite(cents) ? Math.round(cents) : 0;
  const sign = safe < 0 ? "-" : "";
  const abs = Math.abs(safe);
  const rands = Math.floor(abs / 100);
  const rem = String(abs % 100).padStart(2, "0");
  const formattedRands = rands
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${sign}R ${formattedRands}.${rem}`;
}

export function formatMoneyCents(
  cents: number,
  currency: CurrencyCode = "ZAR"
): string {
  if (currency === "ZAR") return formatZarCents(cents);
  const safe = Number.isFinite(cents) ? Math.round(cents) : 0;
  const sign = safe < 0 ? "-" : "";
  const abs = Math.abs(safe);
  const whole = Math.floor(abs / 100);
  const rem = String(abs % 100).padStart(2, "0");
  const formatted = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${sign}${getCurrencySymbol(currency)} ${formatted}.${rem}`;
}

export function computeSampleTotals(
  docType: SampleDocType,
  showVat: boolean
): ComputedSampleTotals {
  const subtotalCents = SAMPLE_ITEMS.reduce(
    (sum, item) => sum + item.qty * item.unitPriceCents,
    0
  );
  const vatCents = showVat ? Math.round((subtotalCents * 15) / 100) : 0;
  const contractTotalCents = subtotalCents + vatCents;

  if (docType === "QUOTE") {
    return {
      heading: "QUOTATION",
      docNumber: "Q-2026-0142",
      issueDate: "15 Jan 2026",
      dueLabel: "Valid Until",
      dueDate: "29 Jan 2026",
      poNumber: "REF-KLOOF-09",
      subtotalCents,
      vatCents,
      contractTotalCents,
      depositPaidOrPrevCents: 0,
      amountDueCents: contractTotalCents,
      remainingUnbilledCents: 0,
    };
  }

  if (docType === "DEPOSIT_INVOICE") {
    const depositCents = Math.round(contractTotalCents / 2);
    return {
      heading: showVat ? "DEPOSIT TAX INVOICE" : "DEPOSIT INVOICE",
      docNumber: "INV-2026-0084",
      issueDate: "16 Jan 2026",
      dueLabel: "Due Date",
      dueDate: "On Receipt",
      poNumber: "PO-2026-8812",
      subtotalCents,
      vatCents,
      contractTotalCents,
      depositPaidOrPrevCents: 0,
      amountDueCents: depositCents,
      remainingUnbilledCents: contractTotalCents - depositCents,
    };
  }

  return {
    heading: showVat ? "TAX INVOICE" : "INVOICE",
    docNumber: "INV-2026-0085",
    issueDate: "22 Jan 2026",
    dueLabel: "Due Date",
    dueDate: "05 Feb 2026",
    poNumber: "PO-2026-8812",
    subtotalCents,
    vatCents,
    contractTotalCents,
    depositPaidOrPrevCents: 0,
    amountDueCents: contractTotalCents,
    remainingUnbilledCents: 0,
  };
}

export interface TemplateLineItem {
  id: string;
  description: string;
  qty: number;
  unitPriceCents: number;
  lineTotalCents: number;
  taxable: boolean;
}

export interface TemplateDocumentModel {
  template: TemplateKey;
  accentColor: string;
  heading: string;
  docNumber: string;
  docKind: "QUOTE" | "INVOICE" | "CREDIT_NOTE";
  status?: DocumentStatus;
  currency: CurrencyCode;
  showVat: boolean;
  issueDate: string;
  dueLabel: string;
  dueDate: string;
  poNumber: string;
  projectRef: string;
  showBanking: boolean;
  seller: {
    name: string;
    address: string;
    email: string;
    phone: string;
    vatNumber: string;
    logoDataUrl: string | null;
    bankName: string;
    accountHolder: string;
    accountNumber: string;
    branchCode: string;
    payShapId: string;
  };
  client: {
    name: string;
    address: string;
    email: string;
    phone: string;
    vatNumber: string;
  };
  items: TemplateLineItem[];
  subtotalCents: number;
  discountLabel: string;
  discountCents: number;
  vatCents: number;
  totalCents: number;
  amountPaidCents: number;
  amountDueCents: number;
  dueAmountLabel: string;
  scopeNarrative: string;
  externalProposalUrl: string;
  externalProposalLabel: string;
  creditForInvoiceId: string | null;
  creditReason: string;
  paymentSummary: PaymentSummaryBlock | null;
  notes: string;
  paymentTerms: string;
  signatureText: string;
  removeBranding: boolean;
  issuedAt: string | null;
}

export function mapSampleToDocumentModel(
  options: TemplatePreviewOptions,
  totals: ComputedSampleTotals
): TemplateDocumentModel {
  const docKind: TemplateDocumentModel["docKind"] =
    options.docType === "QUOTE" ? "QUOTE" : "INVOICE";
  return {
    template: options.template,
    accentColor: options.accentColor,
    heading: totals.heading,
    docNumber: totals.docNumber,
    docKind,
    currency: "ZAR",
    showVat: options.showVat,
    issueDate: totals.issueDate,
    dueLabel: totals.dueLabel,
    dueDate: totals.dueDate,
    poNumber: options.showPoNumber ? totals.poNumber : "",
    projectRef: "",
    showBanking: options.showBanking,
    seller: {
      ...SAMPLE_SELLER,
      logoDataUrl: null,
    },
    client: {
      ...SAMPLE_CLIENT,
      phone: "",
    },
    items: SAMPLE_ITEMS.map((item) => ({
      id: item.id,
      description: item.description,
      qty: item.qty,
      unitPriceCents: item.unitPriceCents,
      lineTotalCents: item.qty * item.unitPriceCents,
      taxable: true,
    })),
    subtotalCents: totals.subtotalCents,
    discountLabel: "Discount",
    discountCents: 0,
    vatCents: totals.vatCents,
    totalCents: totals.contractTotalCents,
    amountPaidCents: totals.depositPaidOrPrevCents,
    amountDueCents: totals.amountDueCents,
    dueAmountLabel:
      options.docType === "DEPOSIT_INVOICE" ? "50% Deposit Due" : "Amount Due",
    scopeNarrative: "",
    externalProposalUrl: "",
    externalProposalLabel: "",
    creditForInvoiceId: null,
    creditReason: "",
    paymentSummary: options.showPaymentSummary
      ? {
          contractTotalCents: totals.contractTotalCents,
          previouslyInvoicedCents: totals.depositPaidOrPrevCents,
          previouslyPaidCents: totals.depositPaidOrPrevCents,
          thisInvoiceDueCents: totals.amountDueCents,
          remainingUnbilledCents: totals.remainingUnbilledCents,
        }
      : null,
    notes: "",
    paymentTerms: "",
    signatureText: "",
    removeBranding: true,
    issuedAt: null,
  };
}

export function mapInvoiceToDocumentModel(
  invoice: Invoice,
  totals: InvoiceTotals
): TemplateDocumentModel {
  const docKind: TemplateDocumentModel["docKind"] =
    invoice.documentType === "QUOTE"
      ? "QUOTE"
      : invoice.documentType === "CREDIT_NOTE"
        ? "CREDIT_NOTE"
        : "INVOICE";
  const hasBanking = Boolean(
    invoice.sender.showEftDetails &&
      (invoice.sender.bankName ||
        invoice.sender.accountNumber ||
        invoice.sender.payShapId)
  );
  const dueDateSource =
    invoice.documentType === "QUOTE" && invoice.validUntil
      ? invoice.validUntil
      : invoice.dueDate;

  return {
    template: invoice.templateKey ?? "clean",
    accentColor: invoice.accentColor || "#065f46",
    heading: getDocumentHeading(invoice.documentType, invoice.vatRegistered),
    docNumber: invoice.documentNumber || "DRAFT",
    docKind,
    status: invoice.status,
    currency: invoice.currency,
    showVat: invoice.vatRegistered,
    issueDate: formatDisplayDate(invoice.issueDate),
    dueLabel: invoice.documentType === "QUOTE" ? "Valid Until" : "Due Date",
    dueDate: formatDisplayDate(dueDateSource),
    poNumber: invoice.poNumber || "",
    projectRef: invoice.projectRef || "",
    showBanking: hasBanking,
    seller: {
      name: invoice.sender.name || "Your Business Name",
      address: invoice.sender.address || "",
      email: invoice.sender.email || "",
      phone: invoice.sender.phone || "",
      vatNumber: invoice.sender.vatNumber || "",
      logoDataUrl:
        invoice.sender.logoDataUrl &&
        invoice.sender.logoDataUrl !== "__PROFILE_LOGO__"
          ? invoice.sender.logoDataUrl
          : null,
      bankName: invoice.sender.bankName || "",
      accountHolder: invoice.sender.accountHolder || "",
      accountNumber: invoice.sender.accountNumber || "",
      branchCode: invoice.sender.branchCode || "",
      payShapId: invoice.sender.payShapId || "",
    },
    client: {
      name: invoice.client.name || "Client Name",
      address: invoice.client.address || "",
      email: invoice.client.email || "",
      phone: invoice.client.phone || "",
      vatNumber: invoice.client.vatNumber || "",
    },
    items: invoice.items.map((item) => {
      const unitCents = Math.round((Number(item.unitRate) || 0) * 100);
      return {
        id: item.id,
        description: item.description || "Line item description",
        qty: Number(item.quantity) || 0,
        unitPriceCents: unitCents,
        lineTotalCents: calculateLineTotalCents(item.quantity, item.unitRate),
        taxable: item.taxable,
      };
    }),
    subtotalCents: totals.subtotalCents,
    discountLabel:
      invoice.discountType === "PERCENTAGE"
        ? `Discount (${invoice.discountValue}%)`
        : "Discount",
    discountCents: totals.discountCents,
    vatCents: totals.vatCents,
    totalCents: totals.totalCents,
    amountPaidCents: totals.amountPaidCents,
    amountDueCents: totals.balanceDueCents,
    dueAmountLabel:
      invoice.status === "DEPOSIT_DUE"
        ? "Deposit Due"
        : invoice.documentType === "CREDIT_NOTE"
          ? "Credit Total"
          : "Balance Due",
    scopeNarrative: invoice.scopeNarrative || "",
    externalProposalUrl: invoice.externalProposalUrl || "",
    externalProposalLabel: invoice.externalProposalLabel || "",
    creditForInvoiceId: invoice.creditForInvoiceId ?? null,
    creditReason: invoice.creditReason || "",
    paymentSummary: invoice.paymentSummary ?? null,
    notes: invoice.notes || "",
    paymentTerms: invoice.paymentTerms || "",
    signatureText: invoice.signatureText || "",
    removeBranding: Boolean(invoice.removeBranding),
    issuedAt: invoice.issuedAt ?? null,
  };
}

export interface TemplateComponentProps {
  options?: TemplatePreviewOptions;
  totals?: ComputedSampleTotals;
  model?: TemplateDocumentModel;
  mode?: "card" | "a4";
  compact?: boolean;
}

export function resolveTemplateModel(
  props: TemplateComponentProps
): TemplateDocumentModel {
  if (props.model) return props.model;
  if (props.options && props.totals) {
    return mapSampleToDocumentModel(props.options, props.totals);
  }
  const fallbackTotals = computeSampleTotals("TAX_INVOICE", true);
  return mapSampleToDocumentModel(
    {
      template: "clean",
      accentColor: "#065f46",
      docType: "TAX_INVOICE",
      showVat: true,
      showPoNumber: true,
      showBanking: true,
      showPaymentSummary: true,
    },
    fallbackTotals
  );
}
