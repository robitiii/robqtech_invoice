import { auth } from "@clerk/nextjs/server";
import { connection, NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import {
  MAX_FREE_SAVED_INVOICES,
  getUserEntitlements,
} from "@/lib/entitlements";
import { calculateInvoiceTotals } from "@/lib/invoice-utils";
import { applyEntitlementsToInvoice } from "@/lib/plan-guard";
import { sanitizeHttpsUrl } from "@/lib/security";
import { Invoice, SavedInvoiceSummary } from "@/types/invoice";

export async function GET(req: NextRequest) {
  await connection();
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawLimit = Number.parseInt(req.nextUrl.searchParams.get("limit") ?? "100", 10);
  const rawOffset = Number.parseInt(req.nextUrl.searchParams.get("offset") ?? "0", 10);
  const limit = Number.isFinite(rawLimit) ? Math.min(200, Math.max(1, rawLimit)) : 100;
  const offset = Number.isFinite(rawOffset) ? Math.max(0, rawOffset) : 0;

  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, document_number, document_type, status, client_name, currency, total_cents, updated_at
    FROM invoices
    WHERE user_id = ${userId}
    ORDER BY updated_at DESC
    LIMIT ${limit}
    OFFSET ${offset}
  `;

  const invoices: SavedInvoiceSummary[] = rows.map((r) => ({
    id: String(r.id),
    documentNumber: String(r.document_number),
    documentType: r.document_type as Invoice["documentType"],
    status: r.status as Invoice["status"],
    clientName: String(r.client_name ?? ""),
    currency: r.currency as Invoice["currency"],
    total: Number(r.total_cents ?? 0) / 100,
    updatedAt: String(r.updated_at),
  }));

  return NextResponse.json({ invoices }, { status: 200 });
}

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { invoice?: Invoice };
    const inv = body.invoice;
    if (!inv) {
      return NextResponse.json(
        { error: "Missing invoice payload" },
        { status: 400 }
      );
    }

    await ensureSchema();
    const sql = getSql();

    const rawId = (inv.id || "").trim();
    const hasValidId =
      rawId !== "draft-default" && /^[a-zA-Z0-9_-]{4,64}$/.test(rawId);
    const invoiceId = hasValidId ? rawId : `inv_${crypto.randomUUID()}`;

    const [entitlements, existing] = await Promise.all([
      getUserEntitlements(userId),
      hasValidId
        ? sql`
            SELECT id FROM invoices WHERE id = ${invoiceId} AND user_id = ${userId} LIMIT 1
          `
        : Promise.resolve([]),
    ]);

    // Enforce Standard/Pro guardrails on branding, logo, & pay-now
    const sanitizedInvoice = applyEntitlementsToInvoice(inv, entitlements);

    // Enforce Free tier 5-invoice cloud save limit on NEW invoices
    if (
      existing.length === 0 &&
      entitlements.plan === "FREE" &&
      entitlements.savedInvoiceCount >= MAX_FREE_SAVED_INVOICES
    ) {
      return NextResponse.json(
        {
          code: "INVOICE_LIMIT_REACHED",
          error: `Free accounts can save up to ${MAX_FREE_SAVED_INVOICES} invoices in the cloud. Upgrade to Standard or Pro for unlimited cloud invoices.`,
        },
        { status: 403 }
      );
    }

    const safePayNowUrl = sanitizeHttpsUrl(sanitizedInvoice.payNowUrl);
    const finalInvoice: Invoice = {
      ...sanitizedInvoice,
      id: invoiceId,
      payNowUrl: safePayNowUrl ?? "",
      updatedAt: new Date().toISOString(),
    };

    const totals = calculateInvoiceTotals(finalInvoice);
    const totalCents = Math.round(totals.total * 100);
    const payload = JSON.stringify(finalInvoice);
    const dueDate = finalInvoice.dueDate || null;

    const upserted = await sql`
      INSERT INTO invoices (
        id, user_id, document_number, document_type, status,
        client_name, client_email, currency, total_cents,
        payload_json, payment_link_url, due_date, updated_at
      )
      VALUES (
        ${invoiceId},
        ${userId},
        ${finalInvoice.documentNumber || "INV-001"},
        ${finalInvoice.documentType},
        ${finalInvoice.status},
        ${finalInvoice.client.name || ""},
        ${finalInvoice.client.email || ""},
        ${finalInvoice.currency},
        ${totalCents},
        ${payload}::jsonb,
        ${finalInvoice.payNowEnabled ? safePayNowUrl : null},
        ${dueDate}::date,
        NOW()
      )
      ON CONFLICT (id)
      DO UPDATE SET
        document_number = EXCLUDED.document_number,
        document_type = EXCLUDED.document_type,
        status = EXCLUDED.status,
        client_name = EXCLUDED.client_name,
        client_email = EXCLUDED.client_email,
        currency = EXCLUDED.currency,
        total_cents = EXCLUDED.total_cents,
        payload_json = EXCLUDED.payload_json,
        payment_link_url = EXCLUDED.payment_link_url,
        due_date = EXCLUDED.due_date,
        updated_at = NOW()
      WHERE invoices.user_id = ${userId}
      RETURNING id
    `;

    if (upserted.length === 0) {
      return NextResponse.json(
        { error: "Forbidden: invoice ID belongs to another account." },
        { status: 403 }
      );
    }

    return NextResponse.json({ ok: true, invoice: finalInvoice }, { status: 200 });
  } catch (err) {
    console.error("POST /api/invoices error:", err);
    return NextResponse.json(
      { error: "Failed to save invoice" },
      { status: 500 }
    );
  }
}
