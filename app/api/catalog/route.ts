import { auth } from "@clerk/nextjs/server";
import { connection, NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";

export async function GET() {
  await connection();
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureSchema();
  const sql = getSql();

  const [items, expenses] = await Promise.all([
    sql`
      SELECT id, description, unit_rate, taxable
      FROM catalog_items
      WHERE user_id = ${userId}
      ORDER BY created_at DESC
    `,
    sql`
      SELECT id, title, category, amount, expense_date
      FROM expenses
      WHERE user_id = ${userId}
      ORDER BY expense_date DESC, created_at DESC
    `,
  ]);

  return NextResponse.json(
    {
      items: items.map((i) => ({
        id: String(i.id),
        description: String(i.description),
        unitRate: Number(i.unit_rate ?? 0),
        taxable: Boolean(i.taxable),
      })),
      expenses: expenses.map((e) => ({
        id: String(e.id),
        title: String(e.title),
        category: String(e.category ?? "General"),
        amount: Number(e.amount ?? 0),
        expenseDate: String(e.expense_date).slice(0, 10),
      })),
    },
    { status: 200 }
  );
}

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    kind?: "item" | "expense";
    description?: string;
    unitRate?: number;
    taxable?: boolean;
    title?: string;
    category?: string;
    amount?: number;
    expenseDate?: string;
  };

  await ensureSchema();
  const sql = getSql();

  if (body.kind === "item") {
    const desc = body.description?.trim();
    if (!desc) {
      return NextResponse.json(
        { error: "Description is required" },
        { status: 400 }
      );
    }
    const id = `cat_${crypto.randomUUID().slice(0, 12)}`;
    const rate = Number(body.unitRate) || 0;
    const taxable = body.taxable !== false;
    await sql`
      INSERT INTO catalog_items (id, user_id, description, unit_rate, taxable)
      VALUES (${id}, ${userId}, ${desc}, ${rate}, ${taxable})
    `;
    return NextResponse.json(
      { ok: true, item: { id, description: desc, unitRate: rate, taxable } },
      { status: 201 }
    );
  }

  if (body.kind === "expense") {
    const title = body.title?.trim();
    if (!title) {
      return NextResponse.json(
        { error: "Expense title is required" },
        { status: 400 }
      );
    }
    const id = `exp_${crypto.randomUUID().slice(0, 12)}`;
    const category = body.category?.trim() || "General";
    const amount = Number(body.amount) || 0;
    const expenseDate =
      body.expenseDate || new Date().toISOString().slice(0, 10);
    await sql`
      INSERT INTO expenses (id, user_id, title, category, amount, expense_date)
      VALUES (${id}, ${userId}, ${title}, ${category}, ${amount}, ${expenseDate}::date)
    `;
    return NextResponse.json(
      {
        ok: true,
        expense: { id, title, category, amount, expenseDate },
      },
      { status: 201 }
    );
  }

  return NextResponse.json({ error: "Invalid kind" }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const kind = req.nextUrl.searchParams.get("kind");
  const id = req.nextUrl.searchParams.get("id");
  if (!id || (kind !== "item" && kind !== "expense")) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  await ensureSchema();
  const sql = getSql();

  if (kind === "item") {
    await sql`DELETE FROM catalog_items WHERE id = ${id} AND user_id = ${userId}`;
  } else {
    await sql`DELETE FROM expenses WHERE id = ${id} AND user_id = ${userId}`;
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
