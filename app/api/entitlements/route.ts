import { auth } from "@clerk/nextjs/server";
import { connection, NextResponse } from "next/server";
import { getUserEntitlements } from "@/lib/entitlements";

export async function GET() {
  await connection();
  try {
    const { userId } = await auth();
    const entitlements = await getUserEntitlements(userId);
    return NextResponse.json(entitlements, { status: 200 });
  } catch (err) {
    console.error("GET /api/entitlements error:", err);
    return NextResponse.json(
      { error: "Failed to load entitlements" },
      { status: 500 }
    );
  }
}
