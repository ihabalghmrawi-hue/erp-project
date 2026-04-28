/**
 * Server-side storage layer — backed by Supabase (PostgreSQL).
 * All reads/writes go through Supabase. No Redis or file fallback needed.
 */
import { getSupabase } from "./supabase";
import { SaaSDatabase } from "@/saas/types";
import { DatabaseState, User, createInitialDatabaseState } from "@/lib/db/database";

// ─── Helpers ──────────────────────────────────────────────────

async function sb() {
  return getSupabase();
}

// ─── Default SaaS state ───────────────────────────────────────

const DEFAULT_SAAS: SaaSDatabase = {
  companies: [],
  superAdmins: [],
  globalCounters: { company: 1, subscription: 1 },
};

// ─── SaaS global state ────────────────────────────────────────

export async function loadSaaSData(): Promise<SaaSDatabase> {
  try {
    const client = await sb();
    const { data, error } = await client
      .from("erp_saas_state")
      .select("data")
      .eq("id", 1)
      .single();

    if (!error && data?.data) return data.data as SaaSDatabase;
  } catch (e) {
    console.error("[storage] loadSaaSData error:", e);
  }
  return { ...DEFAULT_SAAS };
}

export async function saveSaaSData(state: SaaSDatabase): Promise<void> {
  try {
    const client = await sb();
    await client.from("erp_saas_state").upsert({
      id: 1,
      data: state,
      updated_at: new Date().toISOString(),
    });
  } catch (e) {
    console.error("[storage] saveSaaSData error:", e);
  }
}

// ─── Per-tenant state ─────────────────────────────────────────

export async function loadTenantData(companyId: string): Promise<DatabaseState> {
  try {
    const client = await sb();
    const { data, error } = await client
      .from("erp_tenant_state")
      .select("data")
      .eq("company_id", companyId)
      .single();

    if (!error && data?.data) {
      const state = data.data as DatabaseState;
      // Additive migration for fields added post-launch
      if (!state.emailLog) state.emailLog = [];
      if (!Array.isArray(state.salesReps)) state.salesReps = [];
      if (!state.counters) state.counters = { je: 1, inv: 1, po: 1, tx: 1, bs: 1, fp: 1, ps: 1, sr: 1 };
      if (!state.counters.sr) state.counters.sr = 1;
      return state;
    }
  } catch (e) {
    console.error("[storage] loadTenantData error:", e);
  }
  return createInitialDatabaseState();
}

export async function saveTenantData(companyId: string, state: DatabaseState): Promise<void> {
  try {
    // Ensure required fields
    if (!state.emailLog) state.emailLog = [];
    if (!Array.isArray(state.salesReps)) state.salesReps = [];

    const client = await sb();
    await client.from("erp_tenant_state").upsert({
      company_id: companyId,
      data: state,
      updated_at: new Date().toISOString(),
    });
  } catch (e) {
    console.error("[storage] saveTenantData error:", e);
  }
}

// ─── Cross-tenant user lookup ─────────────────────────────────

export async function findTenantUserByEmail(
  email: string
): Promise<{ companyId: string; user: User } | null> {
  try {
    const client = await sb();

    // Use Supabase RPC to query JSONB (equivalent to the pg JSONB query)
    const { data, error } = await client.rpc("find_user_by_email", { p_email: email });
    if (!error && data && data.length > 0) {
      return { companyId: data[0].company_id, user: data[0].user_obj };
    }

    // Fallback: load all tenants and search
    const saas = await loadSaaSData();
    for (const company of saas.companies) {
      const tenant = await loadTenantData(company.id);
      const user = tenant.users.find((u) => u.email === email);
      if (user) return { companyId: company.id, user };
    }
  } catch (e) {
    console.error("[storage] findTenantUserByEmail error:", e);
  }
  return null;
}
