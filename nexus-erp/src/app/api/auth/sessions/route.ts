import { NextRequest, NextResponse } from "next/server";
import { getAuthPayload } from "@/lib/server/auth";
import { revokeToken } from "@/lib/server/jwt";
import { getSupabase } from "@/lib/server/supabase";

// GET /api/auth/sessions — list active sessions
export async function GET(req: NextRequest) {
  const auth = await getAuthPayload(req);
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const client = getSupabase();
    const isPrivileged = auth.role === "superadmin" || auth.role === "admin";
    const url = new URL(req.url);
    const targetUserId = url.searchParams.get("userId");

    let q = client
      .from("refresh_tokens")
      .select("jti, user_id, email, company_id, issued_at, expires_at, user_agent, ip_address")
      .eq("revoked", false)
      .gt("expires_at", new Date().toISOString())
      .order("issued_at", { ascending: false })
      .limit(200);

    if (auth.type === "superadmin") {
      // superadmin sees all
    } else if (isPrivileged && !targetUserId) {
      q = q.eq("company_id", auth.companyId!);
    } else {
      const uid = targetUserId && isPrivileged ? targetUserId : auth.sub;
      q = q.eq("user_id", uid);
    }

    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return NextResponse.json({ sessions: data || [] });
  } catch (e: any) {
    console.error("/api/auth/sessions GET:", e.message);
    return NextResponse.json({ sessions: [] });
  }
}

// DELETE /api/auth/sessions — revoke a session by jti
export async function DELETE(req: NextRequest) {
  const auth = await getAuthPayload(req);
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { jti } = await req.json().catch(() => ({}));
  if (!jti) return NextResponse.json({ error: "jti is required" }, { status: 400 });

  try {
    const client = getSupabase();
    const { data, error } = await client
      .from("refresh_tokens")
      .select("user_id, company_id, expires_at")
      .eq("jti", jti)
      .eq("revoked", false)
      .single();

    if (error || !data) return NextResponse.json({ error: "Session not found" }, { status: 404 });

    const isOwner = data.user_id === auth.sub;
    const isAdmin = auth.role === "superadmin" || (auth.role === "admin" && data.company_id === auth.companyId);
    if (!isOwner && !isAdmin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await revokeToken(jti, new Date(data.expires_at));
    await client.from("refresh_tokens").update({ revoked: true }).eq("jti", jti);

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error("/api/auth/sessions DELETE:", e.message);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
