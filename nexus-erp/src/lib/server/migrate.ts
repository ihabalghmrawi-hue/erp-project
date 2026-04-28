/**
 * Database migration runner using Supabase.
 * All tables are created via Supabase SQL (idempotent — uses IF NOT EXISTS).
 * Run this SQL once in your Supabase project SQL editor.
 *
 * This file now serves as documentation only — migrations run in Supabase dashboard.
 * See: /supabase/schema.sql
 */

export async function runMigrations(): Promise<void> {
  // Migrations are now handled via Supabase SQL editor (schema.sql).
  // No-op here to avoid breaking existing import references.
  console.log("[migrate] Using Supabase — run schema.sql in your Supabase dashboard.");
}
