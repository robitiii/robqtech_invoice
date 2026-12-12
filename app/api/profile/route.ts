import { auth } from "@clerk/nextjs/server";
import { connection, NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { getUserEntitlements } from "@/lib/entitlements";
import { BusinessProfile } from "@/types/invoice";

export async function GET() {
  await connection();
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT profile_json, updated_at
    FROM business_profiles
    WHERE user_id = ${userId}
    LIMIT 1
  `;

  if (rows.length === 0) {
    return NextResponse.json({ profile: null }, { status: 200 });
  }

  return NextResponse.json(
    {
      profile: rows[0].profile_json as BusinessProfile,
      updatedAt: rows[0].updated_at,
    },
    { status: 200 }
  );
}

export async function PUT(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { profile?: BusinessProfile };
    if (!body.profile) {
      return NextResponse.json(
        { error: "Missing profile payload" },
        { status: 400 }
      );
    }

    await ensureSchema();
    const sql = getSql();
    const entitlements = await getUserEntitlements(userId);
    const isPro = entitlements.plan === "PRO";

    let preservedLogo: string | null = null;
    let preservedCustomDomain: string | undefined = undefined;
    if (!isPro) {
      const existingRows = await sql`
        SELECT profile_json
        FROM business_profiles
        WHERE user_id = ${userId}
        LIMIT 1
      `;
      const existingProfile = existingRows[0]?.profile_json as
        | BusinessProfile
        | undefined;
      preservedLogo = existingProfile?.logoDataUrl ?? null;
      preservedCustomDomain = existingProfile?.customDomain;
    }

    const sanitizedProfile: BusinessProfile = {
      ...body.profile,
      logoDataUrl: isPro ? body.profile.logoDataUrl ?? null : preservedLogo,
      customDomain: isPro
        ? body.profile.customDomain
        : preservedCustomDomain,
    };
    const payload = JSON.stringify(sanitizedProfile);

    await sql`
      INSERT INTO business_profiles (user_id, profile_json, updated_at)
      VALUES (${userId}, ${payload}::jsonb, NOW())
      ON CONFLICT (user_id)
      DO UPDATE SET
        profile_json = EXCLUDED.profile_json,
        updated_at = NOW()
    `;

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    console.error("PUT /api/profile error:", err);
    return NextResponse.json(
      { error: "Failed to save business profile" },
      { status: 500 }
    );
  }
}
