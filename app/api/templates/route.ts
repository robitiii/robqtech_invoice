import { auth } from "@clerk/nextjs/server";
import { connection, NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { sanitizeHexColor } from "@/lib/security";
import { DocumentTemplateRecord, TemplateKey } from "@/types/invoice";

const VALID_DOC_TYPES = ["QUOTE", "INVOICE", "CREDIT_NOTE"] as const;
const VALID_PRESETS: TemplateKey[] = ["compact", "clean", "executive", "bold"];

export async function GET(req: NextRequest) {
  await connection();
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const docType = req.nextUrl.searchParams.get("docType")?.toUpperCase();
  const clientId = req.nextUrl.searchParams.get("clientId")?.trim() || null;

  await ensureSchema();
  const sql = getSql();

  const rows = await sql`
    SELECT id, doc_type, client_id, preset_key, theme_config, is_default, updated_at
    FROM document_templates
    WHERE user_id = ${userId}
      ${docType && (VALID_DOC_TYPES as readonly string[]).includes(docType) ? sql`AND doc_type = ${docType}` : sql``}
    ORDER BY (client_id IS NOT NULL) DESC, updated_at DESC
  `;

  const templates: DocumentTemplateRecord[] = rows.map((r) => {
    const cfg = (r.theme_config ?? {}) as { accentColor?: string };
    return {
      id: String(r.id),
      docType: String(r.doc_type) as DocumentTemplateRecord["docType"],
      clientId: r.client_id ? String(r.client_id) : null,
      presetKey: (VALID_PRESETS.includes(r.preset_key as TemplateKey)
        ? r.preset_key
        : "clean") as TemplateKey,
      accentColor: sanitizeHexColor(cfg.accentColor, "#065f46"),
      isDefault: Boolean(r.is_default),
      updatedAt: String(r.updated_at),
    };
  });

  const resolvedDefault = docType
    ? templates.find((t) => clientId && t.clientId === clientId) ??
      templates.find((t) => !t.clientId && t.isDefault) ??
      null
    : null;

  return NextResponse.json({ templates, resolvedDefault }, { status: 200 });
}

export async function PUT(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      docType?: string;
      clientId?: string | null;
      presetKey?: string;
      accentColor?: string;
    };

    const docType = (body.docType ?? "INVOICE").toUpperCase();
    if (!(VALID_DOC_TYPES as readonly string[]).includes(docType)) {
      return NextResponse.json({ error: "Invalid docType" }, { status: 400 });
    }

    const presetKey = (body.presetKey ?? "clean").toLowerCase() as TemplateKey;
    if (!VALID_PRESETS.includes(presetKey)) {
      return NextResponse.json({ error: "Invalid presetKey" }, { status: 400 });
    }

    const accentColor = sanitizeHexColor(body.accentColor, "#065f46");
    const clientId = body.clientId?.trim() || null;

    await ensureSchema();
    const sql = getSql();

    // Deterministic ID per (user, docType, clientId|'default') so repeated saves upsert cleanly
    const idKey = clientId
      ? `tpl_${userId}_${docType}_${clientId}`
      : `tpl_${userId}_${docType}_default`;
    const themeConfig = JSON.stringify({ accentColor });

    await sql`
      INSERT INTO document_templates (
        id, user_id, doc_type, client_id, preset_key, theme_config, is_default, updated_at
      )
      VALUES (
        ${idKey},
        ${userId},
        ${docType},
        ${clientId},
        ${presetKey},
        ${themeConfig}::jsonb,
        TRUE,
        NOW()
      )
      ON CONFLICT (id)
      DO UPDATE SET
        preset_key = EXCLUDED.preset_key,
        theme_config = EXCLUDED.theme_config,
        is_default = TRUE,
        updated_at = NOW()
      WHERE document_templates.user_id = ${userId}
    `;

    const template: DocumentTemplateRecord = {
      id: idKey,
      docType: docType as DocumentTemplateRecord["docType"],
      clientId,
      presetKey,
      accentColor,
      isDefault: true,
      updatedAt: new Date().toISOString(),
    };

    return NextResponse.json({ ok: true, template }, { status: 200 });
  } catch (err) {
    console.error("PUT /api/templates error:", err);
    return NextResponse.json(
      { error: "Failed to save template default" },
      { status: 500 }
    );
  }
}
