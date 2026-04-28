/**
 * POST /api/auth/reset-password  — validate token + update password
 * GET  /api/auth/reset-password?token=xxx — check token validity
 */
import { NextRequest, NextResponse } from "next/server";
import { loadSaaSData, saveSaaSData, loadTenantData, saveTenantData } from "@/lib/server/storage";
import { hashPassword } from "@/lib/server/password";
import { getSupabase } from "@/lib/server/supabase";

// In-memory fallback when Supabase is unavailable
const _memTokens = new Map<string, {
  email: string; companyId: string | null; expiresAt: number; used: boolean;
}>();

async function validateToken(token: string) {
  try {
    const client = getSupabase();
    const { data } = await client
      .from("password_reset_tokens")
      .select("email, company_id, expires_at, used")
      .eq("token", token)
      .single();

    if (!data) return null;
    if (data.used) return null;
    if (new Date(data.expires_at) < new Date()) return null;
    return { email: data.email as string, companyId: data.company_id as string | null };
  } catch {
    const mem = _memTokens.get(token);
    if (!mem || mem.used || mem.expiresAt < Date.now()) return null;
    return { email: mem.email, companyId: mem.companyId };
  }
}

async function markTokenUsed(token: string) {
  try {
    const client = getSupabase();
    await client.from("password_reset_tokens").update({ used: true }).eq("token", token);
  } catch {
    const mem = _memTokens.get(token);
    if (mem) mem.used = true;
  }
}

export async function POST(req: NextRequest) {
  const { token, newPassword } = await req.json().catch(() => ({}));

  if (!token || !newPassword) {
    return NextResponse.json({ error: "الرمز وكلمة المرور الجديدة مطلوبان" }, { status: 400 });
  }
  if (typeof newPassword !== "string" || newPassword.length < 8) {
    return NextResponse.json({ error: "كلمة المرور يجب أن تكون 8 أحرف على الأقل" }, { status: 400 });
  }

  const record = await validateToken(token);
  if (!record) {
    return NextResponse.json({ error: "الرمز غير صالح أو منتهي الصلاحية" }, { status: 400 });
  }

  const hashed = hashPassword(newPassword);
  const { email, companyId } = record;

  const saas = await loadSaaSData();
  const adminIdx = saas.superAdmins.findIndex(a => a.email.toLowerCase() === email.toLowerCase());
  if (adminIdx !== -1) {
    (saas.superAdmins[adminIdx] as any).password = hashed;
    await saveSaaSData(saas);
    await markTokenUsed(token);
    return NextResponse.json({ ok: true, message: "تم تغيير كلمة المرور بنجاح" });
  }

  if (companyId) {
    const tenant = await loadTenantData(companyId);
    const userIdx = tenant.users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    if (userIdx !== -1) {
      tenant.users[userIdx].password = hashed;
      await saveTenantData(companyId, tenant);
      await markTokenUsed(token);
      return NextResponse.json({ ok: true, message: "تم تغيير كلمة المرور بنجاح" });
    }
  }

  return NextResponse.json({ error: "لم يتم العثور على المستخدم" }, { status: 404 });
}

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.json({ valid: false });
  const record = await validateToken(token);
  return NextResponse.json({ valid: !!record, email: record?.email });
}
