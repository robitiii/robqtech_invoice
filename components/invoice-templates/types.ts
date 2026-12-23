export type TemplateKey = "compact" | "clean" | "executive" | "bold";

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

export interface TemplateComponentProps {
  options: TemplatePreviewOptions;
  totals: ComputedSampleTotals;
  compact?: boolean;
}
