import { auth } from "@clerk/nextjs/server";
import { connection, NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { getUserEntitlements } from "@/lib/entitlements";
import { sanitizeCustomDomain, validateLogoDataUrl } from "@/lib/security";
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

    let validatedLogo: string | null = null;
    if (isPro && body.profile.logoDataUrl) {
      const logoCheck = validateLogoDataUrl(body.profile.logoDataUrl);
      if (!logoCheck.ok) {
        return NextResponse.json(
          { error: logoCheck.error ?? "Invalid logo format." },
          { status: 400 }
        );
      }
      validatedLogo = logoCheck.value;
    }

    const sanitizedDomain = isPro
      ? sanitizeCustomDomain(body.profile.customDomain) || undefined
      : preservedCustomDomain;

    const sanitizedProfile: BusinessProfile = {
      ...body.profile,
      name: (body.profile.name ?? "").slice(0, 160),
      email: (body.profile.email ?? "").slice(0, 160),
      phone: (body.profile.phone ?? "").slice(0, 40),
      address: (body.profile.address ?? "").slice(0, 300),
      vatNumber: (body.profile.vatNumber ?? "").slice(0, 30),
      bankName: (body.profile.bankName ?? "").slice(0, 100),
      accountHolder: (body.profile.accountHolder ?? "").slice(0, 160),
      accountNumber: (body.profile.accountNumber ?? "").slice(0, 50),
      branchCode: (body.profile.branchCode ?? "").slice(0, 30),
      payShapId: (body.profile.payShapId ?? "").slice(0, 100),
      logoDataUrl: isPro ? validatedLogo : preservedLogo,
      customDomain: sanitizedDomain,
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
