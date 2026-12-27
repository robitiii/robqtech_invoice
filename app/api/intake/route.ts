import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { getUserEntitlements } from "@/lib/entitlements";
import { checkRateLimit, escapeHtml, getClientIp } from "@/lib/security";
import { BusinessProfile } from "@/types/invoice";

/**
 * Public client intake endpoint.
 * Rate-limited and validated against the target owner's plan before saving.
 */
export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const rl = checkRateLimit(`intake:${ip}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many submissions. Please wait a minute and try again." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const body = (await req.json()) as {
      ownerId?: string;
      name?: string;
      email?: string;
      phone?: string;
      address?: string;
      vatNumber?: string;
    };

    const ownerId = body.ownerId?.trim();
    const name = body.name?.trim().slice(0, 120);
    if (!ownerId || ownerId.length > 100 || !name) {
      return NextResponse.json(
        { error: "Business/Client name is required." },
        { status: 400 }
      );
    }

    const entitlements = await getUserEntitlements(ownerId);
    if (!entitlements.canUseClientDirectory) {
      return NextResponse.json(
        { error: "This client intake link is currently inactive." },
        { status: 403 }
      );
    }

    const sql = getSql();
    const clientId = `cli_${crypto.randomUUID().slice(0, 12)}`;
    const clientEmail = (body.email ?? "").trim().slice(0, 160);
    const clientPhone = (body.phone ?? "").trim().slice(0, 40);
    const clientAddress = (body.address ?? "").trim().slice(0, 300);
    const clientVat = (body.vatNumber ?? "").trim().slice(0, 30);

    await ensureSchema();

    await sql`
      INSERT INTO clients (id, user_id, name, email, phone, address, vat_number)
      VALUES (
        ${clientId},
        ${ownerId},
        ${name},
        ${clientEmail},
        ${clientPhone},
        ${clientAddress},
        ${clientVat}
      )
    `;

    const notifId = `ntf_${crypto.randomUUID().slice(0, 12)}`;
    const notifTitle = `New client details: ${name}`;
    const notifBody =
      [clientEmail, clientPhone].filter(Boolean).join(" • ") ||
      "Ready to invoice";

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
      const ownerProfile = profRows[0]?.profile_json as
        | BusinessProfile
        | undefined;
      const ownerEmail = ownerProfile?.email?.trim();
      if (ownerEmail) {
        const origin = req.nextUrl.origin;
        const safeName = escapeHtml(name);
        const safeEmail = escapeHtml(clientEmail || "—");
        const safePhone = escapeHtml(clientPhone || "—");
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
              "RobQTech Billing <accounts@billing.robqtech.co.za>",
            to: [ownerEmail],
            subject: `New Client Details Submitted: ${name}`,
            html: `
              <p><strong>${safeName}</strong> just submitted their billing details via your RobQTech Billing intake link.</p>
              <p>Email: ${safeEmail}<br/>Phone: ${safePhone}</p>
              <p><a href="${escapeHtml(origin)}/app" style="display:inline-block;padding:10px 18px;background:#0284c7;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;">Open RobQTech Billing</a></p>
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
