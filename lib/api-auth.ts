import crypto from "crypto";
import { auth } from "@clerk/nextjs/server";
import { NextRequest } from "next/server";
import { ensureSchema, getSql } from "./db";

export function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey).digest("hex");
}

/**
 * Authenticates an external platform request via `Authorization: Bearer rqt_live_...`
 * or falls back to an active Clerk session.
 */
export async function authenticateApiRequest(
  req: NextRequest
): Promise<string | null> {
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token.startsWith("rqt_live_")) {
      await ensureSchema();
      const sql = getSql();
      const keyHash = hashApiKey(token);
      const rows = await sql`
        SELECT id, user_id
        FROM api_keys
        WHERE key_hash = ${keyHash}
        LIMIT 1
      `;
      if (rows.length > 0) {
        const keyId = String(rows[0].id);
        await sql`
          UPDATE api_keys SET last_used_at = NOW() WHERE id = ${keyId}
        `.catch(() => {});
        return String(rows[0].user_id);
      }
    }
    return null;
  }

  const { userId } = await auth();
  return userId ?? null;
}
