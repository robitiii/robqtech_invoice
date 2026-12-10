import crypto from "crypto";
import { auth } from "@clerk/nextjs/server";
import { connection, NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { getUserEntitlements } from "@/lib/entitlements";
import { hashApiKey } from "@/lib/api-auth";

export async function GET() {
  await connection();
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, key_prefix, last_used_at, created_at
    FROM api_keys
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
  `;

  return NextResponse.json(
    {
      keys: rows.map((r) => ({
        id: String(r.id),
        name: String(r.name),
        keyPrefix: String(r.key_prefix),
        lastUsedAt: r.last_used_at ? String(r.last_used_at) : null,
        createdAt: String(r.created_at),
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

  const entitlements = await getUserEntitlements(userId);
  if (!entitlements.canSendToClient) {
    return NextResponse.json(
      { code: "PRO_REQUIRED", error: "External API keys require the Pro plan." },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as { name?: string };
  const name = body.name?.trim() || "External Platform Key";
  const rawKey = `rqt_live_${crypto.randomBytes(24).toString("hex")}`;
  const keyHash = hashApiKey(rawKey);
  const keyPrefix = `${rawKey.slice(0, 14)}...`;
  const id = `key_${crypto.randomUUID().slice(0, 12)}`;

  await ensureSchema();
  const sql = getSql();
  await sql`
    INSERT INTO api_keys (id, user_id, name, key_hash, key_prefix)
    VALUES (${id}, ${userId}, ${name}, ${keyHash}, ${keyPrefix})
  `;

  return NextResponse.json(
    { ok: true, id, name, keyPrefix, apiKey: rawKey },
    { status: 201 }
  );
}

export async function DELETE(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing key id" }, { status: 400 });
  }

  await ensureSchema();
  const sql = getSql();
  await sql`
    DELETE FROM api_keys WHERE id = ${id} AND user_id = ${userId}
  `;

  return NextResponse.json({ ok: true }, { status: 200 });
}
