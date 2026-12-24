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
      // Phase 4 P0 schema: templates, presets, payment schedules, quote acceptances, payment ledger, sequences
      tx`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS issued_at TIMESTAMPTZ`,
      tx`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS snapshot_hash TEXT`,
      tx`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS snapshot_json JSONB`,
      tx`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS cached_pdf_key TEXT`,
      tx`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS source_quote_id TEXT`,
      tx`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS credit_for_invoice_id TEXT`,
      tx`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS amount_paid_cents BIGINT NOT NULL DEFAULT 0`,
      tx`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS template_key TEXT NOT NULL DEFAULT 'clean'`,
      tx`ALTER TABLE invoices ADD COLUMN IF NOT EXISTS public_token TEXT`,
      tx`
        CREATE TABLE IF NOT EXISTS document_templates (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          doc_type TEXT NOT NULL,
          client_id TEXT,
          preset_key TEXT NOT NULL DEFAULT 'clean',
          theme_config JSONB NOT NULL DEFAULT '{}'::jsonb,
          is_default BOOLEAN NOT NULL DEFAULT TRUE,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `,
      tx`CREATE INDEX IF NOT EXISTS idx_document_templates_user_type ON document_templates(user_id, doc_type)`,
      tx`
        CREATE TABLE IF NOT EXISTS content_presets (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          category TEXT NOT NULL,
          title TEXT NOT NULL,
          body TEXT NOT NULL,
          is_default BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `,
      tx`CREATE INDEX IF NOT EXISTS idx_content_presets_user_cat ON content_presets(user_id, category)`,
      tx`
        CREATE TABLE IF NOT EXISTS payment_schedules (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          quote_id TEXT NOT NULL,
          sort_order INT NOT NULL DEFAULT 0,
          label TEXT NOT NULL,
          percentage NUMERIC(6, 2) NOT NULL,
          amount_cents BIGINT NOT NULL,
          due_label TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'planned',
          invoice_id TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `,
      tx`CREATE INDEX IF NOT EXISTS idx_payment_schedules_quote ON payment_schedules(quote_id, sort_order)`,
      tx`CREATE INDEX IF NOT EXISTS idx_payment_schedules_invoice ON payment_schedules(invoice_id)`,
      tx`
        CREATE TABLE IF NOT EXISTS quote_acceptances (
          id TEXT PRIMARY KEY,
          quote_id TEXT NOT NULL,
          owner_id TEXT NOT NULL,
          action TEXT NOT NULL,
          signer_name TEXT NOT NULL DEFAULT '',
          signer_email TEXT NOT NULL DEFAULT '',
          accepted_terms BOOLEAN NOT NULL DEFAULT FALSE,
          signature_data_url TEXT,
          revision_note TEXT NOT NULL DEFAULT '',
          snapshot_hash TEXT NOT NULL DEFAULT '',
          ip_address TEXT NOT NULL DEFAULT '',
          user_agent TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `,
      tx`CREATE INDEX IF NOT EXISTS idx_quote_acceptances_quote ON quote_acceptances(quote_id, created_at DESC)`,
      tx`
        CREATE TABLE IF NOT EXISTS invoice_payments (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          invoice_id TEXT NOT NULL,
          amount_cents BIGINT NOT NULL,
          method TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending_verification',
          reference TEXT NOT NULL DEFAULT '',
          note TEXT NOT NULL DEFAULT '',
          paid_at TIMESTAMPTZ,
          verified_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `,
      tx`CREATE INDEX IF NOT EXISTS idx_invoice_payments_invoice ON invoice_payments(invoice_id, created_at DESC)`,
      tx`CREATE INDEX IF NOT EXISTS idx_invoice_payments_user_status ON invoice_payments(user_id, status)`,
      tx`
        CREATE TABLE IF NOT EXISTS document_sequences (
          user_id TEXT NOT NULL,
          doc_kind TEXT NOT NULL,
          seq_year INT NOT NULL,
          last_value INT NOT NULL DEFAULT 0,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (user_id, doc_kind, seq_year)
        )
      `,
      // Monthly outbound email fair-use quota (300/mo per Pro account)
      tx`
        CREATE TABLE IF NOT EXISTS email_usage_monthly (
          user_id TEXT NOT NULL,
          usage_month TEXT NOT NULL,
          sent_count INT NOT NULL DEFAULT 0,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (user_id, usage_month)
        )
      `,
    ]);
    schemaInitialized = true;
  })().catch((err) => {
    schemaPromise = null;
    throw err;
  });

  return schemaPromise;
}
