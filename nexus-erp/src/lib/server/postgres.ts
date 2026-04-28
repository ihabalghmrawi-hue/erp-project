/**
 * Legacy postgres.ts — now delegates to Supabase.
 * Kept for backward compatibility with imports in auth routes.
 */
import { getSupabase } from "./supabase";

export async function query(text: string, params?: any[]) {
  // Use Supabase's rpc for raw SQL if needed
  const client = getSupabase();
  // Supabase doesn't expose raw SQL via JS client except through rpc.
  // Most usages have been migrated to storage.ts. This is a last-resort shim.
  throw new Error(
    `[postgres] Direct SQL not supported with Supabase client. Query: ${text.slice(0, 80)}`
  );
}

export async function close() {
  // No-op — Supabase manages connections
}
