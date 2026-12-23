import { auth } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { ensureSchema, getSql } from "@/lib/db";
import { getUserEntitlements } from "@/lib/entitlements";
import {
  DashboardBootstrapData,
  DashboardClientRow,
  DashboardInvoice,
} from "@/types/dashboard";
import {
  AppNotification,
  BusinessProfile,
  CurrencyCode,
  DocumentStatus,
} from "@/types/invoice";

/**
 * Server-side bootstrap loader for /dashboard and /dashboard/[section].
 * Replaces the 5-request client mount waterfall with 1 auth check + 1 Promise.all batch.
 */
export async function getDashboardBootstrapData(): Promise<DashboardBootstrapData | null> {
  const { userId } = await auth();
  if (!userId) return null;

  await ensureSchema();
  const sql = getSql();
  const hdrs = await headers();
  const host =
    hdrs.get("x-forwarded-host") ??
    hdrs.get("host") ??
    "invoice.robqtech.co.za";
  const proto =
    hdrs.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.0.0.1")
      ? "http"
      : "https");
  const origin = `${proto}://${host}`;

  const [invoiceRows, clientRows, entitlements, profileRows, notifRows] =
    await Promise.all([
      sql`
        SELECT id, document_number, document_type, status, client_name, client_email,
               currency, total_cents, due_date, reminder_count, last_reminded_at,
               auto_remind, sent_at, paid_at, updated_at,
               approved_at, approved_by, converted_invoice_id,
               issued_at, amount_paid_cents, source_quote_id, credit_for_invoice_id, template_key
        FROM invoices
        WHERE user_id = ${userId}
        ORDER BY updated_at DESC
        LIMIT 200
      `,
      sql`
        SELECT
          c.id,
          c.name,
          c.email,
          c.phone,
          c.address,
          c.vat_number,
          COALESCE(agg.pending_cents, 0) AS pending_cents,
          COALESCE(agg.overdue_cents, 0) AS overdue_cents,
          COALESCE(agg.paid_cents, 0) AS paid_cents
        FROM clients c
        LEFT JOIN (
          SELECT
            LOWER(TRIM(client_name)) AS client_key,
            SUM(CASE WHEN status = 'SENT' THEN total_cents ELSE 0 END) AS pending_cents,
            SUM(CASE WHEN status = 'OVERDUE' THEN total_cents ELSE 0 END) AS overdue_cents,
            SUM(CASE WHEN status = 'PAID' THEN total_cents ELSE 0 END) AS paid_cents
          FROM invoices
          WHERE user_id = ${userId}
            AND document_type <> 'QUOTE'
            AND TRIM(client_name) <> ''
          GROUP BY LOWER(TRIM(client_name))
        ) agg ON agg.client_key = LOWER(TRIM(c.name))
        WHERE c.user_id = ${userId}
        ORDER BY c.name ASC
      `,
      getUserEntitlements(userId),
      sql`
        SELECT profile_json
        FROM business_profiles
        WHERE user_id = ${userId}
        LIMIT 1
      `,
      sql`
        SELECT id, title, body, client_id, read, created_at
        FROM notifications
        WHERE user_id = ${userId}
        ORDER BY created_at DESC
        LIMIT 20
      `,
    ]);

  const invoices: DashboardInvoice[] = invoiceRows.map((r) => ({
    id: String(r.id),
    documentNumber: String(r.document_number),
    documentType: String(r.document_type),
    status: String(r.status) as DocumentStatus,
    clientName: String(r.client_name ?? ""),
    clientEmail: String(r.client_email ?? ""),
    currency: String(r.currency ?? "ZAR") as CurrencyCode,
    total: Number(r.total_cents ?? 0) / 100,
    dueDate: r.due_date ? String(r.due_date).slice(0, 10) : null,
    reminderCount: Number(r.reminder_count ?? 0),
    autoRemind: Boolean(r.auto_remind),
    hostedUrl: `${origin}/i/${String(r.id)}`,
    sentAt: r.sent_at ? String(r.sent_at) : null,
    paidAt: r.paid_at ? String(r.paid_at) : null,
    updatedAt: String(r.updated_at),
    approvedAt: r.approved_at ? String(r.approved_at) : null,
    approvedBy: r.approved_by ? String(r.approved_by) : null,
    convertedInvoiceId: r.converted_invoice_id
      ? String(r.converted_invoice_id)
      : null,
    issuedAt: r.issued_at ? String(r.issued_at) : null,
    amountPaidCents: Number(r.amount_paid_cents ?? 0),
    sourceQuoteId: r.source_quote_id ? String(r.source_quote_id) : null,
    creditForInvoiceId: r.credit_for_invoice_id
      ? String(r.credit_for_invoice_id)
      : null,
    templateKey: r.template_key ? String(r.template_key) : "clean",
  }));

  const clients: DashboardClientRow[] = clientRows.map((c) => ({
    id: String(c.id),
    name: String(c.name),
    email: String(c.email ?? ""),
    phone: String(c.phone ?? ""),
    address: String(c.address ?? ""),
    vatNumber: String(c.vat_number ?? ""),
    totals: {
      pending: Number(c.pending_cents ?? 0) / 100,
      overdue: Number(c.overdue_cents ?? 0) / 100,
      paid: Number(c.paid_cents ?? 0) / 100,
    },
  }));

  const profile = (profileRows[0]?.profile_json ?? null) as BusinessProfile | null;

  const notifications: AppNotification[] = notifRows.map((n) => ({
    id: String(n.id),
    title: String(n.title),
    body: String(n.body ?? ""),
    clientId: n.client_id ? String(n.client_id) : null,
    read: Boolean(n.read),
    createdAt: String(n.created_at),
  }));

  return { invoices, clients, entitlements, profile, notifications };
}
