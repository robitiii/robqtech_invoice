import { auth } from "@clerk/nextjs/server";
import { connection, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { AppNotification } from "@/types/invoice";

export async function GET() {
  await connection();
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ notifications: [] }, { status: 200 });
  }

  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, title, body, client_id, read, created_at
    FROM notifications
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
    LIMIT 20
  `;

  const notifications: AppNotification[] = rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    body: String(r.body ?? ""),
    clientId: r.client_id ? String(r.client_id) : null,
    read: Boolean(r.read),
    createdAt: String(r.created_at),
  }));

  return NextResponse.json({ notifications }, { status: 200 });
}

export async function PATCH() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureSchema();
  const sql = getSql();
  await sql`
    UPDATE notifications
    SET read = TRUE
    WHERE user_id = ${userId} AND read = FALSE
  `;

  return NextResponse.json({ ok: true }, { status: 200 });
}
