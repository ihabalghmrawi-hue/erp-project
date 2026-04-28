/**
 * Server-side Supabase client (service role — full DB access, never expose to browser).
 * Used by all API routes to read/write PostgreSQL via Supabase.
 */
import { createClient, SupabaseClient } from "@supabase/supabase-js";

let _client: SupabaseClient | null = null;

function getEnvConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing Supabase env vars. Expected NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in nexus-erp/.env.local"
    );
  }

  if (!/^https?:\/\//i.test(url)) {
    throw new Error(
      "Invalid NEXT_PUBLIC_SUPABASE_URL. It must be a full https URL and should not contain a Supabase key."
    );
  }

  if (/^https?:\/\//i.test(key)) {
    throw new Error(
      "Invalid SUPABASE_SERVICE_ROLE_KEY. It looks like a URL, which usually means the Supabase URL and key were swapped."
    );
  }

  return { url, key };
}

export function getSupabase(): SupabaseClient {
  if (_client) return _client;
  const { url, key } = getEnvConfig();
  _client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return _client;
}
