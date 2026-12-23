import {
  AppNotification,
  BusinessProfile,
  CurrencyCode,
  DocumentStatus,
  UserEntitlements,
} from "@/types/invoice";

export interface DashboardInvoice {
  id: string;
  documentNumber: string;
  documentType: string;
  status: DocumentStatus;
  clientName: string;
  clientEmail: string;
  currency: CurrencyCode;
  total: number;
  dueDate: string | null;
  reminderCount: number;
  autoRemind: boolean;
  hostedUrl: string;
  sentAt?: string | null;
  paidAt?: string | null;
  updatedAt?: string;
  approvedAt?: string | null;
  approvedBy?: string | null;
  convertedInvoiceId?: string | null;
  issuedAt?: string | null;
  amountPaidCents?: number;
  sourceQuoteId?: string | null;
  creditForInvoiceId?: string | null;
  templateKey?: string;
}

export interface DashboardClientRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  vatNumber: string;
  totals: { pending: number; overdue: number; paid: number };
}

export interface DashboardBootstrapData {
  invoices: DashboardInvoice[];
  clients: DashboardClientRow[];
  entitlements: UserEntitlements;
  profile: BusinessProfile | null;
  notifications: AppNotification[];
}
