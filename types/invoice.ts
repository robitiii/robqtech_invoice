export type CurrencyCode = "ZAR" | "USD" | "EUR" | "GBP";

export type DocumentType = "INVOICE" | "TAX_INVOICE" | "QUOTE";

export type DocumentStatus = "DRAFT" | "SENT" | "PAID" | "OVERDUE";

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
  requiresFullTaxInvoiceDetails: boolean;
}
