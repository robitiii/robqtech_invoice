import { auth } from "@clerk/nextjs/server";
import { connection, NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { getUserEntitlements } from "@/lib/entitlements";
import { SavedClient } from "@/types/invoice";

export async function GET() {
  await connection();
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const entitlements = await getUserEntitlements(userId);
  if (!entitlements.canUseClientDirectory) {
    return NextResponse.json(
      {
        code: "STANDARD_REQUIRED",
        error: "Client Directory requires Standard or Pro plan.",
      },
      { status: 403 }
    );
  }

  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, email, phone, address, vat_number
    FROM clients
    WHERE user_id = ${userId}
    ORDER BY name ASC
  `;

  const clients: SavedClient[] = rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    email: String(r.email ?? ""),
    phone: String(r.phone ?? ""),
    address: String(r.address ?? ""),
    vatNumber: String(r.vat_number ?? ""),
  }));

  return NextResponse.json({ clients }, { status: 200 });
}

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const entitlements = await getUserEntitlements(userId);
  if (!entitlements.canUseClientDirectory) {
    return NextResponse.json(
      {
        code: "STANDARD_REQUIRED",
        error: "Client Directory requires Standard or Pro plan.",
      },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as {
      client?: Omit<SavedClient, "id"> & { id?: string };
    };
    const c = body.client;
    if (!c || !c.name?.trim()) {
      return NextResponse.json(
        { error: "Client name is required" },
        { status: 400 }
      );
    }

    const id = c.id || `cli_${crypto.randomUUID().slice(0, 12)}`;
    await ensureSchema();
    const sql = getSql();

    await sql`
      INSERT INTO clients (id, user_id, name, email, phone, address, vat_number)
      VALUES (
        ${id},
        ${userId},
        ${c.name.trim()},
        ${c.email ?? ""},
        ${c.phone ?? ""},
        ${c.address ?? ""},
        ${c.vatNumber ?? ""}
      )
      ON CONFLICT (id)
      DO UPDATE SET
        name = EXCLUDED.name,
        email = EXCLUDED.email,
        phone = EXCLUDED.phone,
        address = EXCLUDED.address,
        vat_number = EXCLUDED.vat_number
    `;

    return NextResponse.json(
      { ok: true, client: { ...c, id } },
      { status: 200 }
    );
  } catch (err) {
    console.error("POST /api/clients error:", err);
    return NextResponse.json(
      { error: "Failed to save client" },
      { status: 500 }
    );
  }
}
