import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/server/supabase";
import { getAuthPayload } from "@/lib/server/auth";
import crypto from "crypto";

function computeHash(payload: any) {
  try {
    return crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const auth = await getAuthPayload(req);
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { userId, userName, action, module, description, oldValues, newValues, ipAddress, userAgent, error } = body;

    const xff = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "";
    const ip  = ipAddress || (xff ? xff.split(",")[0].trim() : "");
    const ua  = userAgent || req.headers.get("user-agent") || "";
    const createdAt = new Date().toISOString();
    const hash = computeHash({ userId, action, module, description, oldValues, newValues, createdAt });

    const client = getSupabase();
    const { data, error: dbErr } = await client.from("audit_log").insert({
      user_id: userId || null,
      user_name: userName || null,
      action: action || null,
      module: module || null,
      description: description || null,
      old_values: oldValues || null,
      new_values: newValues || null,
      ip_address: ip || null,
      user_agent: ua || null,
      error: error || null,
      hash: hash || null,
      created_at: createdAt,
    }).select("id, created_at").single();

    if (dbErr) throw new Error(dbErr.message);
    return NextResponse.json({ ok: true, id: data?.id ?? null, created_at: data?.created_at ?? createdAt }, { status: 201 });
  } catch (e: any) {
    console.error("/api/audit POST error:", e?.message || e);
    return NextResponse.json({ error: e?.message || String(e) }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const auth = await getAuthPayload(req);
  if (!auth || (auth.role !== "superadmin" && auth.role !== "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const url = new URL(req.url);
    const page       = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
    const perPage    = Math.min(200, Math.max(1, parseInt(url.searchParams.get("perPage") || "25", 10)));
    const userId     = url.searchParams.get("userId");
    const action     = url.searchParams.get("action");
    const module     = url.searchParams.get("module");
    const search     = url.searchParams.get("search");
    const from       = url.searchParams.get("from");
    const to         = url.searchParams.get("to");

    const client = getSupabase();
    let q = client.from("audit_log").select(
      "id, user_id, user_name, action, module, description, old_values, new_values, ip_address, user_agent, error, created_at",
      { count: "exact" }
    );

    if (userId)  q = q.eq("user_id", userId);
    if (action)  q = q.eq("action", action);
    if (module)  q = q.eq("module", module);
    if (from)    q = q.gte("created_at", from);
    if (to)      q = q.lte("created_at", to);
    if (search)  q = (q as any).or(`description.ilike.%${search}%,user_name.ilike.%${search}%,module.ilike.%${search}%`);

    const offset = (page - 1) * perPage;
    const { data, count, error: dbErr } = await q
      .order("created_at", { ascending: false })
      .range(offset, offset + perPage - 1);

    if (dbErr) throw new Error(dbErr.message);

    const rows = (data || []).map((r: any) => ({
      id: r.id,
      timestamp: r.created_at,
      userId: r.user_id,
      user: r.user_name,
      action: r.action,
      module: r.module,
      description: r.description,
      oldValues: r.old_values,
      newValues: r.new_values,
      ipAddress: r.ip_address,
      userAgent: r.user_agent,
      error: r.error,
      readonly: true,
    }));

    return NextResponse.json({ rows, total: count ?? 0, page, perPage });
  } catch (e: any) {
    console.error("/api/audit GET error:", e?.message || e);
    return NextResponse.json({ error: e?.message || String(e) }, { status: 500 });
  }
}
