import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { nextDocumentNumber } from "@/lib/document-sequences";
import {
  calculateInvoiceTotalsCents,
  centsToRands,
  splitTotalByPercentages,
} from "@/lib/invoice-utils";
import { stripInlineLogo } from "@/lib/logo-store";
import { computeSnapshotHash } from "@/lib/snapshots";
import { Invoice, PaymentScheduleRow } from "@/types/invoice";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  await ensureSchema();
  const sql = getSql();

  const [quoteRows, scheduleRows] = await Promise.all([
    sql`
      SELECT id, document_number, document_type, currency, total_cents, converted_invoice_id
      FROM invoices
      WHERE id = ${id} AND user_id = ${userId}
      LIMIT 1
    `,
    sql`
      SELECT id, quote_id, sort_order, label, percentage, amount_cents, due_label, status, invoice_id, created_at
      FROM payment_schedules
      WHERE quote_id = ${id} AND user_id = ${userId}
      ORDER BY sort_order ASC
    `,
  ]);

  if (quoteRows.length === 0) {
    return NextResponse.json({ error: "Quote not found" }, { status: 404 });
  }

  const schedules: PaymentScheduleRow[] = scheduleRows.map((s) => ({
    id: String(s.id),
    quoteId: String(s.quote_id),
    sortOrder: Number(s.sort_order ?? 0),
    label: String(s.label),
    percentage: Number(s.percentage ?? 0),
    amountCents: Number(s.amount_cents ?? 0),
    dueLabel: String(s.due_label ?? ""),
    status: String(s.status) as PaymentScheduleRow["status"],
    invoiceId: s.invoice_id ? String(s.invoice_id) : null,
    createdAt: String(s.created_at),
  }));

  return NextResponse.json(
    {
      quoteId: id,
      contractTotalCents: Number(quoteRows[0].total_cents ?? 0),
      currency: String(quoteRows[0].currency ?? "ZAR"),
      schedules,
    },
    { status: 200 }
  );
}

interface MilestoneInput {
  label: string;
  percentage: number;
  dueLabel?: string;
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    mode?: "full" | "deposit_balance" | "milestones" | "issue_milestone";
    depositPercent?: number;
    milestones?: MilestoneInput[];
    scheduleId?: string;
  };

  const mode = body.mode ?? "full";
  await ensureSchema();
  const sql = getSql();

  const quoteRows = await sql`
    SELECT id, user_id, document_number, document_type, currency, total_cents, payload_json
    FROM invoices
    WHERE id = ${id} AND user_id = ${userId}
    LIMIT 1
  `;

  if (quoteRows.length === 0) {
    return NextResponse.json({ error: "Quote not found" }, { status: 404 });
  }

  const row = quoteRows[0];
  if (String(row.document_type) !== "QUOTE") {
    return NextResponse.json(
      { error: "Only quotations can be converted using payment schedules." },
      { status: 400 }
    );
  }

  const quote = row.payload_json as Invoice;
  const quoteTotals = calculateInvoiceTotalsCents(quote);
  const contractTotalCents = quoteTotals.totalCents;

  // Issue a single planned milestone from an existing schedule
  if (mode === "issue_milestone") {
    if (!body.scheduleId) {
      return NextResponse.json(
        { error: "Missing scheduleId" },
        { status: 400 }
      );
    }

    const schedRows = await sql`
      SELECT id, quote_id, sort_order, label, percentage, amount_cents, due_label, status, invoice_id
      FROM payment_schedules
      WHERE quote_id = ${id} AND user_id = ${userId}
      ORDER BY sort_order ASC
    `;

    const target = schedRows.find((s) => String(s.id) === body.scheduleId);
    if (!target) {
      return NextResponse.json(
        { error: "Milestone not found" },
        { status: 404 }
      );
    }
    if (target.invoice_id) {
      return NextResponse.json(
        {
          ok: true,
          alreadyIssued: true,
          invoiceId: String(target.invoice_id),
        },
        { status: 200 }
      );
    }

    const previouslyInvoicedCents = schedRows
      .filter((s) => s.invoice_id && String(s.id) !== body.scheduleId)
      .reduce((acc, s) => acc + Number(s.amount_cents ?? 0), 0);
    const previouslyPaidCents = schedRows
      .filter((s) => String(s.status) === "paid")
      .reduce((acc, s) => acc + Number(s.amount_cents ?? 0), 0);
    const thisDueCents = Number(target.amount_cents ?? 0);
    const remainingUnbilledCents = Math.max(
      0,
      contractTotalCents - previouslyInvoicedCents - thisDueCents
    );

    const isDeposit = Number(target.sort_order) === 0 && schedRows.length > 1;
    const invDoc = await buildMilestoneInvoice({
      userId,
      quote,
      quoteId: id,
      contractTotalCents,
      previouslyInvoicedCents,
      previouslyPaidCents,
      thisDueCents,
      remainingUnbilledCents,
      scheduleLabel: `${String(target.label)} (${Number(target.percentage)}%)`,
      status: isDeposit ? "DEPOSIT_DUE" : "SENT",
    });

    await sql`
      UPDATE payment_schedules
      SET status = 'invoiced', invoice_id = ${invDoc.id}
      WHERE id = ${body.scheduleId} AND user_id = ${userId}
    `;

    return NextResponse.json(
      { ok: true, invoiceId: invDoc.id, documentNumber: invDoc.documentNumber },
      { status: 201 }
    );
  }

  // Create fresh schedule (or full 100% conversion)
  let planned: MilestoneInput[] = [];
  if (mode === "full") {
    planned = [{ label: "Full Contract Invoice", percentage: 100, dueLabel: "Net 7" }];
  } else if (mode === "deposit_balance") {
    const dep = Math.min(99, Math.max(1, Number(body.depositPercent ?? 50)));
    planned = [
      { label: `${dep}% Deposit`, percentage: dep, dueLabel: "On Receipt" },
      { label: `${100 - dep}% Final Balance`, percentage: 100 - dep, dueLabel: "On Completion" },
    ];
  } else if (mode === "milestones") {
    planned = Array.isArray(body.milestones) ? body.milestones : [];
    if (planned.length === 0) {
      return NextResponse.json(
        { error: "Provide at least one milestone." },
        { status: 400 }
      );
    }
  } else {
    return NextResponse.json({ error: "Invalid conversion mode" }, { status: 400 });
  }

  let splitCents: number[];
  try {
    splitCents = splitTotalByPercentages(
      contractTotalCents,
      planned.map((m) => Number(m.percentage))
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid milestone split" },
      { status: 400 }
    );
  }

  // Avoid wiping already-invoiced schedules
  const existingScheds = await sql`
    SELECT id FROM payment_schedules
    WHERE quote_id = ${id} AND user_id = ${userId} AND invoice_id IS NOT NULL
    LIMIT 1
  `;
  if (existingScheds.length > 0) {
    return NextResponse.json(
      {
        error:
          "This quote already has an issued milestone invoice. Issue the remaining planned milestones instead.",
      },
      { status: 409 }
    );
  }

  await sql`
    DELETE FROM payment_schedules
    WHERE quote_id = ${id} AND user_id = ${userId}
  `;

  const createdSchedules: PaymentScheduleRow[] = [];
  for (let i = 0; i < planned.length; i++) {
    const schedId = `sch_${crypto.randomUUID().slice(0, 16)}`;
    const m = planned[i];
    const amt = splitCents[i];
    const dueLabel = (m.dueLabel ?? "").slice(0, 60);
    const label = (m.label || `Milestone ${i + 1}`).slice(0, 100);
    await sql`
      INSERT INTO payment_schedules (
        id, user_id, quote_id, sort_order, label, percentage, amount_cents, due_label, status
      )
      VALUES (
        ${schedId}, ${userId}, ${id}, ${i}, ${label}, ${Number(m.percentage)}, ${amt}, ${dueLabel}, 'planned'
      )
    `;
    createdSchedules.push({
      id: schedId,
      quoteId: id,
      sortOrder: i,
      label,
      percentage: Number(m.percentage),
      amountCents: amt,
      dueLabel,
      status: "planned",
      invoiceId: null,
      createdAt: new Date().toISOString(),
    });
  }

  // Auto-issue the first item (Full Invoice or Deposit/Milestone 1)
  const first = createdSchedules[0];
  const remainingUnbilledCents = Math.max(0, contractTotalCents - first.amountCents);
  const invDoc = await buildMilestoneInvoice({
    userId,
    quote,
    quoteId: id,
    contractTotalCents,
    previouslyInvoicedCents: 0,
    previouslyPaidCents: 0,
    thisDueCents: first.amountCents,
    remainingUnbilledCents,
    scheduleLabel:
      createdSchedules.length > 1
        ? `${first.label} (${first.percentage}%)`
        : undefined,
    status: createdSchedules.length > 1 ? "DEPOSIT_DUE" : "SENT",
  });

  await sql.transaction((tx) => [
    tx`
      UPDATE payment_schedules
      SET status = 'invoiced', invoice_id = ${invDoc.id}
      WHERE id = ${first.id} AND user_id = ${userId}
    `,
    tx`
      UPDATE invoices
      SET converted_invoice_id = ${invDoc.id},
          status = 'APPROVED',
          updated_at = NOW()
      WHERE id = ${id} AND user_id = ${userId}
    `,
  ]);

  first.status = "invoiced";
  first.invoiceId = invDoc.id;

  return NextResponse.json(
    {
      ok: true,
      invoiceId: invDoc.id,
      documentNumber: invDoc.documentNumber,
      schedules: createdSchedules,
    },
    { status: 201 }
  );
}

async function buildMilestoneInvoice(params: {
  userId: string;
  quote: Invoice;
  quoteId: string;
  contractTotalCents: number;
  previouslyInvoicedCents: number;
  previouslyPaidCents: number;
  thisDueCents: number;
  remainingUnbilledCents: number;
  scheduleLabel?: string;
  status: "SENT" | "DEPOSIT_DUE";
}): Promise<Invoice> {
  const sql = getSql();
  const invId = `inv_${crypto.randomUUID()}`;
  const docNumber = await nextDocumentNumber(params.userId, "INVOICE");
  const nowIso = new Date().toISOString();
  const issueDate = nowIso.slice(0, 10);
  const dueDate =
    params.status === "DEPOSIT_DUE"
      ? issueDate
      : new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

  const isPartial = Boolean(params.scheduleLabel);
  const items = isPartial
    ? [
        {
          id: `li-${crypto.randomUUID().slice(0, 8)}`,
          description: `${params.scheduleLabel} - Ref Quote ${params.quote.documentNumber}`,
          quantity: 1,
          unitRate: params.quote.vatRegistered
            ? centsToRands(Math.round((params.thisDueCents * 100) / 115))
            : centsToRands(params.thisDueCents),
          taxable: params.quote.vatRegistered,
        },
      ]
    : params.quote.items;

  const inv: Invoice = stripInlineLogo({
    ...params.quote,
    id: invId,
    documentType: params.quote.vatRegistered ? "TAX_INVOICE" : "INVOICE",
    status: params.status,
    documentNumber: docNumber,
    issueDate,
    dueDate,
    dueDatePreset: params.status === "DEPOSIT_DUE" ? "ON_RECEIPT" : "NET_7",
    items,
    discountValue: isPartial ? 0 : params.quote.discountValue,
    amountPaid: 0,
    sourceQuoteId: params.quoteId,
    paymentSummary: {
      contractTotalCents: params.contractTotalCents,
      previouslyInvoicedCents: params.previouslyInvoicedCents,
      previouslyPaidCents: params.previouslyPaidCents,
      thisInvoiceDueCents: params.thisDueCents,
      remainingUnbilledCents: params.remainingUnbilledCents,
      scheduleLabel: params.scheduleLabel,
    },
    issuedAt: nowIso,
    updatedAt: nowIso,
  });

  const snapshotHash = computeSnapshotHash(inv);
  inv.snapshotHash = snapshotHash;
  const cachedPdfKey = `pdf/${params.userId}/${invId}/${snapshotHash.slice(0, 12)}.pdf`;

  await sql`
    INSERT INTO invoices (
      id, user_id, document_number, document_type, status,
      client_name, client_email, currency, total_cents,
      payload_json, payment_link_url, due_date, sent_at,
      issued_at, snapshot_hash, snapshot_json, cached_pdf_key,
      source_quote_id, template_key, updated_at
    )
    VALUES (
      ${invId},
      ${params.userId},
      ${docNumber},
      ${inv.documentType},
      ${inv.status},
      ${inv.client.name || ""},
      ${inv.client.email || ""},
      ${inv.currency},
      ${params.thisDueCents},
      ${JSON.stringify(inv)}::jsonb,
      ${inv.payNowEnabled ? inv.payNowUrl || null : null},
      ${dueDate}::date,
      NOW(),
      ${nowIso}::timestamptz,
      ${snapshotHash},
      ${JSON.stringify(inv)}::jsonb,
      ${cachedPdfKey},
      ${params.quoteId},
      ${inv.templateKey ?? "clean"},
      NOW()
    )
  `;

  return inv;
}
