/**
 * Storage layer for saas-admin — backed by Supabase (PostgreSQL).
 */
import { getSupabase } from "./supabase";
import { SaaSDatabase, ActivityLog, ActivityType, Invoice, NotificationRecord } from "./types";
import { hashPassword } from "./password";
import { v4 as uuidv4 } from "uuid";

// ── Default state ─────────────────────────────────────────────

function defaultSaaS(): SaaSDatabase {
  return {
    companies: [],
    superAdmins: [],
    invoices: [],
    activityLogs: [],
    notifications: [],
    globalCounters: { company: 1, subscription: 1, invoice: 1 },
  };
}

// ── Migrate old data to new schema ────────────────────────────

function migrate(db: any): SaaSDatabase {
  if (!db.invoices) db.invoices = [];
  if (!db.activityLogs) db.activityLogs = [];
  if (!db.notifications) db.notifications = [];
  if (!db.globalCounters.invoice) db.globalCounters.invoice = 1;
  db.companies = (db.companies || []).map((c: any) => ({
    ...c,
    subscription: { currency: "SAR", ...c.subscription },
    usageStats: { totalWarehouses: 0, invoicesThisMonth: 0, ...c.usageStats },
  }));
  return db as SaaSDatabase;
}

// ── Load ──────────────────────────────────────────────────────

export async function loadSaaS(): Promise<SaaSDatabase> {
  try {
    const client = getSupabase();
    const { data, error } = await client
      .from("erp_saas_state")
      .select("data")
      .eq("id", 1)
      .single();

    if (!error && data?.data) return migrate(data.data);
  } catch (e) {
    console.error("[saas-admin/storage] loadSaaS error:", e);
  }

  // First time: bootstrap fresh state with super admin from env
  const fresh = defaultSaaS();
  await bootstrapSuperAdmin(fresh);
  await saveSaaS(fresh);
  return fresh;
}

// ── Save ──────────────────────────────────────────────────────

export async function saveSaaS(db: SaaSDatabase): Promise<void> {
  try {
    const client = getSupabase();
    await client.from("erp_saas_state").upsert({
      id: 1,
      data: db,
      updated_at: new Date().toISOString(),
    });
  } catch (e) {
    console.error("[saas-admin/storage] saveSaaS error:", e);
  }
}

// ── Bootstrap super admin from env ────────────────────────────

async function bootstrapSuperAdmin(db: SaaSDatabase): Promise<void> {
  const email    = process.env.INITIAL_ADMIN_EMAIL;
  const password = process.env.INITIAL_ADMIN_PASSWORD;
  const name     = process.env.INITIAL_ADMIN_NAME || "Super Admin";
  if (!email || !password) return;
  if (db.superAdmins.some(a => a.email === email)) return;
  db.superAdmins.push({
    id: uuidv4(),
    name,
    email: email.toLowerCase(),
    password: hashPassword(password),
    createdAt: new Date().toISOString(),
  });
}

// ── Tenant data ────────────────────────────────────────────────

export async function loadTenantData(companyId: string): Promise<any> {
  try {
    const client = getSupabase();
    const { data, error } = await client
      .from("erp_tenant_state")
      .select("data")
      .eq("company_id", companyId)
      .single();

    if (!error && data?.data) return data.data;
  } catch (e) {
    console.error("[saas-admin/storage] loadTenantData error:", e);
  }
  return null;
}

export async function saveTenantData(companyId: string, tenantData: any): Promise<void> {
  try {
    const client = getSupabase();
    await client.from("erp_tenant_state").upsert({
      company_id: companyId,
      data: tenantData,
      updated_at: new Date().toISOString(),
    });
  } catch (e) {
    console.error("[saas-admin/storage] saveTenantData error:", e);
  }
}

// ── Activity Logging ──────────────────────────────────────────

export async function logActivity(
  db: SaaSDatabase,
  adminId: string,
  adminName: string,
  type: ActivityType,
  targetId?: string,
  targetName?: string,
  metadata?: Record<string, any>
): Promise<void> {
  const log: ActivityLog = {
    id: uuidv4(),
    adminId,
    adminName,
    type,
    targetId,
    targetName,
    metadata,
    createdAt: new Date().toISOString(),
  };
  db.activityLogs = [log, ...(db.activityLogs || [])].slice(0, 500);
}

// ── Invoice Generation ────────────────────────────────────────

export function generateInvoice(db: SaaSDatabase, companyId: string): Invoice {
  const company = db.companies.find(c => c.id === companyId)!;
  const num = String(db.globalCounters.invoice).padStart(5, "0");
  db.globalCounters.invoice++;

  const invoice: Invoice = {
    id: `inv_${num}`,
    companyId: company.id,
    companyName: company.name,
    planId: company.subscription.planId,
    amount: company.subscription.amount,
    currency: company.subscription.currency || "SAR",
    status: "unpaid",
    billingCycle: company.subscription.billingCycle,
    issuedAt: new Date().toISOString(),
    dueAt: addDays(new Date(), 7),
    periodStart: company.subscription.startDate,
    periodEnd: company.subscription.endDate,
  };

  db.invoices = [invoice, ...(db.invoices || [])];
  return invoice;
}

// ── Helpers ────────────────────────────────────────────────────

export function nextId(db: SaaSDatabase, key: "company" | "subscription"): string {
  const n = db.globalCounters[key];
  db.globalCounters[key]++;
  return String(n).padStart(4, "0");
}

export function addDays(date: string | Date, days: number): string {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
