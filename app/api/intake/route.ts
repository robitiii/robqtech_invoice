import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { BusinessProfile } from "@/types/invoice";

/**
 * Public client intake endpoint.
 * Saves client details into the owner's Client Directory, creates an in-app
 * notification, and optionally emails the owner via Resend.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      ownerId?: string;
      name?: string;
      email?: string;
      phone?: string;
      address?: string;
      vatNumber?: string;
    };

    const ownerId = body.ownerId?.trim();
    const name = body.name?.trim();
    if (!ownerId || !name) {
      return NextResponse.json(
        { error: "Business/Client name is required." },
        { status: 400 }
      );
    }

    await ensureSchema();
    const sql = getSql();
    const clientId = `cli_${crypto.randomUUID().slice(0, 12)}`;
    const clientEmail = body.email?.trim() ?? "";
    const clientPhone = body.phone?.trim() ?? "";

    await sql`
      INSERT INTO clients (id, user_id, name, email, phone, address, vat_number)
      VALUES (
        ${clientId},
        ${ownerId},
        ${name},
        ${clientEmail},
        ${clientPhone},
        ${body.address?.trim() ?? ""},
        ${body.vatNumber?.trim() ?? ""}
      )
    `;

    const notifId = `ntf_${crypto.randomUUID().slice(0, 12)}`;
    const notifTitle = `New client details: ${name}`;
    const notifBody = [clientEmail, clientPhone].filter(Boolean).join(" • ") || "Ready to invoice";

    await sql`
      INSERT INTO notifications (id, user_id, title, body, client_id, read)
      VALUES (${notifId}, ${ownerId}, ${notifTitle}, ${notifBody}, ${clientId}, FALSE)
    `;

    // Optional email alert to the business owner if Resend + owner email exist
    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey) {
      const profRows = await sql`
        SELECT profile_json FROM business_profiles WHERE user_id = ${ownerId} LIMIT 1
      `;
      const ownerProfile = profRows[0]?.profile_json as BusinessProfile | undefined;
      const ownerEmail = ownerProfile?.email?.trim();
      if (ownerEmail) {
        const origin = req.nextUrl.origin;
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
            "Idempotency-Key": `intake-${notifId}`,
          },
          body: JSON.stringify({
            from:
              process.env.RESEND_FROM_EMAIL ||
              "RobQTech Billing <onboarding@resend.dev>",
            to: [ownerEmail],
            subject: `New Client Details Submitted: ${name}`,
            html: `
              <p><strong>${name}</strong> just submitted their billing details via your RobQTech Billing intake link.</p>
              <p>Email: ${clientEmail || "—"}<br/>Phone: ${clientPhone || "—"}</p>
              <p><a href="${origin}/app" style="display:inline-block;padding:10px 18px;background:#0284c7;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;">Open RobQTech Billing</a></p>
            `,
          }),
        }).catch(() => {});
      }
    }

    return NextResponse.json({ ok: true, id: clientId }, { status: 200 });
  } catch (err) {
    console.error("POST /api/intake error:", err);
    return NextResponse.json(
      { error: "Unable to save client details right now." },
      { status: 500 }
    );
  }
}
