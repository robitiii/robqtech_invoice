import { auth } from "@clerk/nextjs/server";
import { connection, NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { ContentPreset, ContentPresetCategory } from "@/types/invoice";

const VALID_CATEGORIES: ContentPresetCategory[] = [
  "scope",
  "terms",
  "payment_terms",
];

export async function GET(req: NextRequest) {
  await connection();
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const category = req.nextUrl.searchParams.get("category")?.trim();
  await ensureSchema();
  const sql = getSql();

  const rows =
    category && VALID_CATEGORIES.includes(category as ContentPresetCategory)
      ? await sql`
          SELECT id, category, title, body, is_default, created_at
          FROM content_presets
          WHERE user_id = ${userId} AND category = ${category}
          ORDER BY is_default DESC, created_at DESC
        `
      : await sql`
          SELECT id, category, title, body, is_default, created_at
          FROM content_presets
          WHERE user_id = ${userId}
          ORDER BY category ASC, is_default DESC, created_at DESC
        `;

  const presets: ContentPreset[] = rows.map((r) => ({
    id: String(r.id),
    category: String(r.category) as ContentPresetCategory,
    title: String(r.title),
    body: String(r.body),
    isDefault: Boolean(r.is_default),
    createdAt: String(r.created_at),
  }));

  return NextResponse.json({ presets }, { status: 200 });
}

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      category?: string;
      title?: string;
      body?: string;
      isDefault?: boolean;
    };

    const category = (body.category ?? "scope").trim() as ContentPresetCategory;
    const title = (body.title ?? "").trim().slice(0, 100);
    const text = (body.body ?? "").trim().slice(0, 4000);
    const isDefault = Boolean(body.isDefault);

    if (!VALID_CATEGORIES.includes(category)) {
      return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    }
    if (!title || !text) {
      return NextResponse.json(
        { error: "Title and body are required." },
        { status: 400 }
      );
    }

    await ensureSchema();
    const sql = getSql();
    const id = `prs_${crypto.randomUUID().slice(0, 16)}`;

    if (isDefault) {
      await sql`
        UPDATE content_presets
        SET is_default = FALSE
        WHERE user_id = ${userId} AND category = ${category}
      `;
    }

    await sql`
      INSERT INTO content_presets (id, user_id, category, title, body, is_default)
      VALUES (${id}, ${userId}, ${category}, ${title}, ${text}, ${isDefault})
    `;

    const preset: ContentPreset = {
      id,
      category,
      title,
      body: text,
      isDefault,
      createdAt: new Date().toISOString(),
    };

    return NextResponse.json({ ok: true, preset }, { status: 201 });
  } catch (err) {
    console.error("POST /api/presets error:", err);
    return NextResponse.json(
      { error: "Failed to save preset" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Missing preset id" }, { status: 400 });
  }

  await ensureSchema();
  const sql = getSql();
  await sql`
    DELETE FROM content_presets
    WHERE id = ${id} AND user_id = ${userId}
  `;

  return NextResponse.json({ ok: true }, { status: 200 });
}
