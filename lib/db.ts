import { neon } from "@neondatabase/serverless";

let schemaInitialized = false;
let schemaPromise: Promise<void> | null = null;

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured.");
  }
  return neon(url);
}

/**
 * Idempotently creates core RobQTech Billing tables and scaling indexes
 * in a single batched transaction, deduplicated across concurrent cold-start requests.
 */
export async function ensureSchema(): Promise<void> {
  if (schemaInitialized) return;
  if (schemaPromise) return schemaPromise;

  schemaPromise = (async () => {
    const sql = getSql();
    await sql.transaction((tx) => [
      tx`
        CREATE TABLE IF NOT EXISTS business_profiles (
          user_id TEXT PRIMARY KEY,
          profile_json JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `,
      tx`
        CREATE TABLE IF NOT EXISTS subscriptions (
          user_id TEXT PRIMARY KEY,
          plan TEXT NOT NULL DEFAULT 'FREE',
          status TEXT NOT NULL DEFAULT 'active',
          gateway_customer_id TEXT,
          gateway_subscription_code TEXT,
          current_period_end TIMESTAMPTZ,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `,
      tx`
        CREATE TABLE IF NOT EXISTS invoices (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          document_number TEXT NOT NULL,
          document_type TEXT NOT NULL,
          status TEXT NOT NULL,
          client_name TEXT NOT NULL DEFAULT '',
          client_email TEXT NOT NULL DEFAULT '',
          currency TEXT NOT NULL DEFAULT 'ZAR',
          total_cents BIGINT NOT NULL DEFAULT 0,
          payload_json JSONB NOT NULL,
          payment_link_url TEXT,
          sent_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `,
      tx`CREATE INDEX IF NOT EXISTS idx_invoices_user_id ON invoices(user_id)`,
      tx`
        CREATE TABLE IF NOT EXISTS clients (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          name TEXT NOT NULL,
          email TEXT NOT NULL DEFAULT '',
          phone TEXT NOT NULL DEFAULT '',
          address TEXT NOT NULL DEFAULT '',
          vat_number TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `,
      tx`CREATE INDEX IF NOT EXISTS idx_clients_user_id ON clients(user_id)`,
      tx`
        CREATE TABLE IF NOT EXISTS notifications (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          title TEXT NOT NULL,
          body TEXT NOT NULL DEFAULT '',
          client_id TEXT,
          read BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `,
      tx`CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id)`,
      tx`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS due_date DATE`,
      tx`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ`,
      tx`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS last_reminded_at TIMESTAMPTZ`,
      tx`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS reminder_count INT NOT NULL DEFAULT 0`,
      tx`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS auto_remind BOOLEAN NOT NULL DEFAULT TRUE`,
      tx`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ`,
      tx`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS approved_by TEXT`,
      tx`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS converted_invoice_id TEXT`,
      tx`ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS user_email TEXT`,
      tx`ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS trial_reminded_at TIMESTAMPTZ`,
      tx`
        CREATE TABLE IF NOT EXISTS api_keys (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          name TEXT NOT NULL,
          key_hash TEXT NOT NULL UNIQUE,
          key_prefix TEXT NOT NULL,
          last_used_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `,
      tx`CREATE INDEX IF NOT EXISTS idx_api_keys_user_id ON api_keys(user_id)`,
      tx`
        CREATE TABLE IF NOT EXISTS catalog_items (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          description TEXT NOT NULL,
          unit_rate NUMERIC(12, 2) NOT NULL DEFAULT 0,
          taxable BOOLEAN NOT NULL DEFAULT TRUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `,
      tx`
        CREATE TABLE IF NOT EXISTS expenses (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          title TEXT NOT NULL,
          category TEXT NOT NULL DEFAULT 'General',
          amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
          expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `,
      tx`
        CREATE TABLE IF NOT EXISTS eft_upgrade_requests (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          user_email TEXT NOT NULL,
          plan TEXT NOT NULL,
          amount_zar NUMERIC(10, 2) NOT NULL,
          reference_code TEXT NOT NULL,
          bank_proof_ref TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          rejection_reason TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          reviewed_at TIMESTAMPTZ
        )
      `,
      tx`ALTER TABLE eft_upgrade_requests ADD COLUMN IF NOT EXISTS rejection_reason TEXT`,
      // Composite indexes for scaled reads, dashboard pagination, and daily cron
      tx`CREATE INDEX IF NOT EXISTS idx_invoices_user_updated ON invoices(user_id, updated_at DESC)`,
      tx`CREATE INDEX IF NOT EXISTS idx_invoices_user_status_updated ON invoices(user_id, status, updated_at DESC)`,
      tx`CREATE INDEX IF NOT EXISTS idx_invoices_user_client_email ON invoices(user_id, client_email)`,
      tx`CREATE INDEX IF NOT EXISTS idx_invoices_overdue_cron ON invoices(status, document_type, due_date)`,
      tx`CREATE INDEX IF NOT EXISTS idx_subscriptions_plan_status ON subscriptions(plan, status, current_period_end)`,
      tx`CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id, created_at DESC)`,
      tx`CREATE INDEX IF NOT EXISTS idx_clients_user_created ON clients(user_id, created_at DESC)`,
      tx`
        CREATE TABLE IF NOT EXISTS payfast_checkouts (
          payment_id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          user_email TEXT NOT NULL DEFAULT '',
          plan TEXT NOT NULL,
          amount_zar NUMERIC(10, 2) NOT NULL,
          checkout_mode TEXT NOT NULL DEFAULT 'custom',
          status TEXT NOT NULL DEFAULT 'initiated',
          pf_payment_id TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          completed_at TIMESTAMPTZ
        )
      `,
      tx`CREATE INDEX IF NOT EXISTS idx_payfast_checkouts_user_created ON payfast_checkouts(user_id, created_at DESC)`,
    ]);
    schemaInitialized = true;
  })().catch((err) => {
    schemaPromise = null;
    throw err;
  });

  return schemaPromise;
}
