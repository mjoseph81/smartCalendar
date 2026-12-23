import { db } from "./db";
import crypto from "node:crypto";

// In-memory session store & rate limiter for Admin PIN login
const activeSessions = new Map<string, number>(); // token -> expiresAt
const failedAttempts = new Map<string, { count: number; lockedUntil: number }>(); // ip -> { count, lockedUntil }

const RATE_LIMIT_MAX_ATTEMPTS = 5;
const RATE_LIMIT_LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export function verifyAdminPin(pin: string, clientIp: string): { success: boolean; token?: string; error?: string } {
  const now = Date.now();
  const record = failedAttempts.get(clientIp);

  if (record && record.lockedUntil > now) {
    const remainingMin = Math.ceil((record.lockedUntil - now) / 60000);
    return { success: false, error: `Too many failed PIN attempts. Locked out for ${remainingMin} minute(s).` };
  }

  const authRow = db.query("SELECT pin_hash, salt FROM admin_auth WHERE id = 1").get() as { pin_hash: string; salt: string } | undefined;
  if (!authRow) {
    return { success: false, error: "Admin authentication not configured." };
  }

  const testHash = crypto.createHash("sha256").update(pin + authRow.salt).digest("hex");
  if (testHash === authRow.pin_hash) {
    // Reset attempts on success
    failedAttempts.delete(clientIp);

    // Generate secure token
    const token = crypto.randomBytes(32).toString("hex");
    activeSessions.set(token, now + SESSION_TTL_MS);
    return { success: true, token };
  } else {
    // Increment failures
    const current = record && record.lockedUntil <= now ? record.count : (record?.count || 0);
    const newCount = current + 1;
    const lockedUntil = newCount >= RATE_LIMIT_MAX_ATTEMPTS ? now + RATE_LIMIT_LOCKOUT_MS : 0;
    failedAttempts.set(clientIp, { count: newCount, lockedUntil });

    const remaining = RATE_LIMIT_MAX_ATTEMPTS - newCount;
    if (lockedUntil > 0) {
      return { success: false, error: "Too many failed PIN attempts. Locked out for 15 minutes." };
    }
    return { success: false, error: `Invalid PIN. ${remaining} attempt(s) remaining before lockout.` };
  }
}

export function validateAdminSession(req: Request): boolean {
  const cookieHeader = req.headers.get("cookie") || "";
  const match = cookieHeader.match(/admin_token=([a-f0-9]{64})/);
  if (!match) return false;

  const token = match[1];
  const expiresAt = activeSessions.get(token);
  if (!expiresAt) return false;

  if (Date.now() > expiresAt) {
    activeSessions.delete(token);
    return false;
  }
  return true;
}

export async function handleAdminLogin(req: Request, clientIp: string): Promise<Response> {
  try {
    const body = await req.json() as { pin?: string };
    if (!body.pin || typeof body.pin !== "string") {
      return Response.json({ error: "PIN is required" }, { status: 400 });
    }

    const result = verifyAdminPin(body.pin, clientIp);
    if (!result.success) {
      return Response.json({ error: result.error }, { status: 401 });
    }

    // Set cookie and return success
    const headers = new Headers({
      "Content-Type": "application/json",
      "Set-Cookie": `admin_token=${result.token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400`,
    });
    return new Response(JSON.stringify({ status: "ok" }), { status: 200, headers });
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }
}

export function handleGetSettings(_req: Request): Response {
  const rows = db.query("SELECT key, value FROM settings").all() as { key: string; value: string }[];
  const settings: Record<string, string> = {};
  for (const row of rows) {
    settings[row.key] = row.value;
  }
  return Response.json(settings);
}

export async function handleUpdateSettings(req: Request): Promise<Response> {
  try {
    const body = await req.json() as Record<string, string>;
    const update = db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)");
    
    const transaction = db.transaction((updates: Record<string, string>) => {
      for (const [k, v] of Object.entries(updates)) {
        if (typeof v === "string") {
          update.run(k, v);
        }
      }
    });

    transaction(body);
    return Response.json({ status: "ok" });
  } catch {
    return Response.json({ error: "Failed to update settings" }, { status: 500 });
  }
}

