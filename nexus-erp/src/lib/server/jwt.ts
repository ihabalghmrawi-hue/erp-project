import * as jwt from "jsonwebtoken";
import { getSupabase } from "./supabase";
import { randomUUID } from "crypto";

export type Role = "superadmin" | "admin" | "accountant" | "sales" | "cashier" | "viewer";

function getSecret(): string {
  const secret = process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("FATAL: JWT_SECRET env variable must be set in production.");
    }
    console.warn("[jwt] WARNING: JWT_SECRET not set. Using insecure dev fallback.");
    return "dev-insecure-fallback-do-not-use-in-production";
  }
  if (secret.length < 32) {
    console.warn("[jwt] WARNING: JWT_SECRET is too short. Use at least 32 random characters.");
  }
  return secret;
}

function getRefreshSecret(): string {
  const secret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("FATAL: JWT_REFRESH_SECRET env variable must be set in production.");
  }
  return (secret ?? "dev-refresh-fallback") + "_refresh";
}

const ACCESS_EXPIRES_IN  = process.env.JWT_EXPIRES_IN         || "15m";
const REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || "7d";

export interface JWTPayload {
  sub: string;
  email: string;
  type: "superadmin" | "company";
  role: Role;
  companyId?: string;
  permissions?: string[];
  jti?: string;
}

// ── In-memory revocation cache ────────────────────────────────
const _revokedCache = new Map<string, number>(); // jti → expiry epoch ms

function _pruneCache() {
  const now = Date.now();
  _revokedCache.forEach((exp, jti) => {
    if (exp < now) _revokedCache.delete(jti);
  });
}

export async function revokeToken(jti: string, expiresAt: Date): Promise<void> {
  _revokedCache.set(jti, expiresAt.getTime());
  try {
    const client = getSupabase();
    await client.from("revoked_tokens").upsert({
      jti,
      revoked_at: new Date().toISOString(),
      expires_at: expiresAt.toISOString(),
    });
  } catch (e) {
    console.error("[jwt] Failed to persist revoked token:", e);
  }
}

export async function isTokenRevoked(jti: string): Promise<boolean> {
  const cached = _revokedCache.get(jti);
  if (cached !== undefined) {
    if (cached < Date.now()) { _revokedCache.delete(jti); return false; }
    return true;
  }
  try {
    _pruneCache();
    const client = getSupabase();
    const { data } = await client
      .from("revoked_tokens")
      .select("expires_at")
      .eq("jti", jti)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

    if (data) {
      _revokedCache.set(jti, new Date(data.expires_at).getTime());
      return true;
    }
  } catch {
    // DB unavailable — fall back to cache (miss = allow)
  }
  return false;
}

export function signToken(payload: Omit<JWTPayload, "exp">): string {
  const withJti = { ...payload, jti: randomUUID() };
  return jwt.sign(withJti, getSecret(), { expiresIn: ACCESS_EXPIRES_IN as any });
}

export function signRefreshToken(payload: Pick<JWTPayload, "sub" | "email" | "type" | "role" | "companyId">): string {
  const withJti = { ...payload, jti: randomUUID() };
  return jwt.sign(withJti, getRefreshSecret(), { expiresIn: REFRESH_EXPIRES_IN as any });
}

export function verifyToken(token: string): JWTPayload {
  return jwt.verify(token, getSecret()) as JWTPayload;
}

export function verifyRefreshToken(token: string): JWTPayload {
  return jwt.verify(token, getRefreshSecret()) as JWTPayload;
}

export function tokenExpiryDate(decoded: { exp?: number }): Date {
  return decoded.exp ? new Date(decoded.exp * 1000) : new Date(Date.now() + 8 * 60 * 60 * 1000);
}
