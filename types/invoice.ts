export type CurrencyCode = "ZAR" | "USD" | "EUR" | "GBP";

export type DocumentType = "INVOICE" | "TAX_INVOICE" | "QUOTE" | "CREDIT_NOTE";

export type DocumentStatus =
  | "DRAFT"
  | "SENT"
  | "APPROVED"
  | "DEPOSIT_DUE"
  | "PENDING_VERIFICATION"
  | "PARTIALLY_PAID"
  | "PAID"
  | "OVERDUE"
  | "CREDITED";

export type TemplateKey = "compact" | "clean" | "executive" | "bold";

export type EditorMode = "quick" | "service";

export type PaymentMethod = "payfast" | "eft" | "payshap" | "cash";

export type PaymentRecordStatus =
  | "pending_verification"
  | "cleared"
  | "rejected";

export type ContentPresetCategory = "scope" | "terms" | "payment_terms";

export interface PaymentSummaryBlock {
  contractTotalCents: number;
  previouslyInvoicedCents: number;
  previouslyPaidCents: number;
  thisInvoiceDueCents: number;
  remainingUnbilledCents: number;
  scheduleLabel?: string;
}

export interface MilestoneDraft {
  id: string;
  label: string;
  percentage: number;
  dueLabel?: string;
}

export interface InvoicePaymentRecord {
  id: string;
  invoiceId: string;
  amountCents: number;
  method: PaymentMethod;
  status: PaymentRecordStatus;
  reference: string;
  note: string;
  paidAt: string | null;
  verifiedAt: string | null;
  createdAt: string;
}

export interface PaymentScheduleRow {
  id: string;
  quoteId: string;
  sortOrder: number;
  label: string;
  percentage: number;
  amountCents: number;
  dueLabel: string;
  status: "planned" | "invoiced" | "paid";
  invoiceId: string | null;
  createdAt: string;
}

export interface ContentPreset {
  id: string;
  category: ContentPresetCategory;
  title: string;
  body: string;
  isDefault: boolean;
  createdAt?: string;
}

export interface DocumentTemplateRecord {
  id: string;
  docType: "QUOTE" | "INVOICE" | "CREDIT_NOTE";
  clientId: string | null;
  presetKey: TemplateKey;
  accentColor: string;
  isDefault: boolean;
  updatedAt?: string;
}

export interface QuoteAcceptanceRecord {
  id: string;
  quoteId: string;
  action: "approved" | "revision_requested";
  signerName: string;
  signerEmail: string;
  acceptedTerms: boolean;
  signatureDataUrl: string | null;
  revisionNote: string;
  snapshotHash: string;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
}

export type DiscountType = "PERCENTAGE" | "FIXED";

export type DueDatePreset =
  | "ON_RECEIPT"
  | "NET_7"
  | "NET_14"
  | "NET_30"
  | "CUSTOM";

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitRate: number;
  taxable: boolean;
}

export interface BusinessProfile {
  name: string;
  email: string;
  phone: string;
  address: string;
  vatNumber: string;
  logoDataUrl: string | null;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  branchCode: string;
  payShapId: string;
  showEftDetails: boolean;
  customDomain?: string;
  autoConvertApprovedQuotes?: boolean;
}

export interface ClientDetails {
  name: string;
  email: string;
  phone: string;
  address: string;
  vatNumber: string;
}

export interface Invoice {
  id: string;
  documentType: DocumentType;
  status: DocumentStatus;
  documentNumber: string;
  poNumber: string;
  issueDate: string;
  dueDate: string;
  dueDatePreset: DueDatePreset;
  currency: CurrencyCode;
  accentColor: string;
  vatRegistered: boolean;
  sender: BusinessProfile;
  client: ClientDetails;
  items: LineItem[];
  discountType: DiscountType;
  discountValue: number;
  amountPaid: number;
  notes: string;
  signatureText: string;
  payNowEnabled: boolean;
  payNowUrl: string;
  removeBranding: boolean;
  updatedAt: string;
  approvedAt?: string | null;
  approvedBy?: string | null;
  convertedInvoiceId?: string | null;
  // Phase 4 P0 fields (all optional for full backward compatibility)
  templateKey?: TemplateKey;
  editorMode?: EditorMode;
  scopeNarrative?: string;
  projectRef?: string;
  validUntil?: string;
  externalProposalUrl?: string;
  externalProposalLabel?: string;
  sourceQuoteId?: string | null;
  creditForInvoiceId?: string | null;
  creditReason?: string;
  issuedAt?: string | null;
  snapshotHash?: string | null;
  paymentSummary?: PaymentSummaryBlock | null;
  milestones?: MilestoneDraft[];
  paymentTerms?: string;
}

export type UserPlan = "FREE" | "STANDARD" | "PRO";

export type ProFeatureKey =
  | "REMOVE_BRANDING"
  | "CLIENT_DIRECTORY"
  | "PAY_NOW_LINK"
  | "CLOUD_SYNC"
  | "INVOICE_LIMIT"
  | "SEND_TO_CLIENT"
  | "UPGRADE_CTA";

export interface UserEntitlements {
  authenticated: boolean;
  userId: string | null;
  plan: UserPlan;
  savedInvoiceCount: number;
  maxFreeInvoices: number;
  canRemoveBranding: boolean;
  canUseClientDirectory: boolean;
  canSendToClient: boolean;
  canEmbedPayNow: boolean;
  isTrialing: boolean;
  trialEndsAt: string | null;
  trialDaysLeft: number;
  hasUsedTrial: boolean;
  subscriptionStatus?: "active" | "trialing" | "canceled" | "expired" | "none";
  currentPeriodEnd?: string | null;
  isAdmin?: boolean;
}

export interface SavedInvoiceSummary {
  id: string;
  documentNumber: string;
  documentType: DocumentType;
  status: DocumentStatus;
  clientName: string;
  currency: CurrencyCode;
  total: number;
  updatedAt: string;
}

export interface SavedClient {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  vatNumber: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  clientId: string | null;
  read: boolean;
  createdAt: string;
}

export interface InvoiceTotals {
  subtotal: number;
  discountAmount: number;
  netSubtotal: number;
  vatAmount: number;
  total: number;
  balanceDue: number;
  subtotalCents: number;
  discountCents: number;
  netSubtotalCents: number;
  vatCents: number;
  totalCents: number;
  amountPaidCents: number;
  balanceDueCents: number;
  requiresFullTaxInvoiceDetails: boolean;
}
