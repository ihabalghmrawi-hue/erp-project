"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { SaaSDB } from "../saasDB";
import { TenantDB } from "../tenantDB";
import { Company } from "../types";
import { User } from "@/lib/db/database";
import { C, S } from "@/lib/engine/design";

interface Props {
  onLogin: (company: Company, user: User, token?: string) => void;
  onRegister: () => void;
}

type Screen = "login" | "2fa" | "forgot" | "reset";

export function CompanyLogin({ onLogin, onRegister }: Props) {
  const [screen, setScreen] = useState<Screen>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpToken, setTotpToken] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [forgotEmail, setForgotEmail] = useState("");
  const [resetResult, setResetResult] = useState<{ token?: string; resetLink?: string; message?: string } | null>(null);
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetDone, setResetDone] = useState(false);

  const goLogin = () => {
    setScreen("login");
    setError("");
    setResetResult(null);
    setResetDone(false);
  };

  const handleLogin = async () => {
    if (!email || !password) {
      setError("البريد وكلمة المرور مطلوبان");
      return;
    }
    if (screen === "2fa" && !totpToken) {
      setError("أدخل رمز التحقق من تطبيق المصادقة");
      return;
    }

    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/company-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, totpToken: totpToken || undefined }),
      });

      let data: any = {};
      try {
        data = await res.json();
      } catch {
        setError("خطأ في الخادم. تأكد من إعدادات البيئة وحاول مجددًا.");
        return;
      }

      if (data.error === "2fa_required") {
        setScreen("2fa");
        setLoading(false);
        return;
      }

      if (!res.ok) {
        if (res.status === 429) setError(data.error || "محاولات كثيرة. انتظر قليلًا ثم أعد المحاولة.");
        else if (res.status >= 500) setError(`خطأ في الخادم (${res.status}).`);
        else setError(data.error || "البريد أو كلمة المرور غير صحيحة");
        return;
      }

      const { company, user, tenantData, token } = data;
      const db = SaaSDB.get();
      if (!db.companies.find((c) => c.id === company.id)) {
        db.companies.push(company);
        SaaSDB.save();
      }
      TenantDB.load(company.id);
      Object.assign(TenantDB.get(), tenantData);
      TenantDB.save();
      onLogin(company, user, token);
    } catch {
      setError("تعذر الاتصال بالخادم. تحقق من اتصال الإنترنت.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async () => {
    if (!forgotEmail) {
      setError("أدخل بريدك الإلكتروني");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail }),
      });
      const data = await res.json();
      setResetResult(data);
    } catch {
      setError("حدث خطأ في الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (!resetToken) {
      setError("أدخل رمز إعادة التعيين");
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      setError("كلمة المرور يجب أن تكون 8 أحرف على الأقل");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("كلمتا المرور غير متطابقتان");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: resetToken, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "الرمز غير صالح");
        return;
      }
      setResetDone(true);
    } catch {
      setError("حدث خطأ في الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  };

  const cardStyle = { background: C.surface, borderRadius: 16, padding: 40, boxShadow: "0 8px 40px rgba(0,0,0,0.12)" };
  const linkBtn = { background: "none", border: "none", color: C.accent, fontSize: 12, fontWeight: 700, cursor: "pointer", textDecoration: "underline" } as const;
  const darkInput: CSSProperties = {
    width: "100%",
    borderRadius: 10,
    padding: "11px 14px",
    fontSize: 14,
    outline: "none",
    background: "#1e1610",
    border: "1px solid #3a3020",
    color: "#f0e8d8",
  };

  return (
    <div style={{ minHeight: "100vh", background: "#130f09", display: "flex", alignItems: "center", justifyContent: "center", direction: "rtl", padding: 16 }}>
      <div style={{ width: "100%", maxWidth: 1040, display: "grid", gridTemplateColumns: "minmax(300px,1fr) minmax(340px,460px)", borderRadius: 18, overflow: "hidden", boxShadow: "0 22px 70px rgba(0,0,0,0.35)" }}>
        <div style={{ position: "relative", padding: "2rem", minHeight: 580, background: "linear-gradient(145deg, #0d4a42 0%, #0a3a32 50%, #062820 100%)" }}>
          <div style={{ position: "absolute", inset: 0, backgroundImage: "linear-gradient(rgba(255,255,255,0.028) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.028) 1px, transparent 1px)", backgroundSize: "36px 36px" }} />
          <div style={{ position: "absolute", top: "35%", left: "50%", transform: "translate(-50%,-50%)", width: 320, height: 320, background: "radial-gradient(circle, rgba(14,160,120,0.14) 0%, transparent 70%)" }} />
          <div style={{ position: "relative", zIndex: 2, marginTop: 320 }}>
            <div style={{ fontSize: 30, fontWeight: 800, color: "#fff", lineHeight: 1.35, marginBottom: 10 }}>منصة موحّدة لقرارات أعمال أكثر ذكاءً</div>
            <div style={{ fontSize: 14, color: "rgba(255,255,255,0.6)", lineHeight: 1.8, maxWidth: 420 }}>
              EzyERP يمنحك مركز قيادة متكامل لأعمالك مع رؤية شاملة للمبيعات والمخزون والمحاسبة وإدارة الفرق.
            </div>
          </div>
        </div>

        <div style={{ padding: "2.2rem 2.4rem", display: "flex", flexDirection: "column", minHeight: 580, background: "#130f09" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 15, background: "linear-gradient(135deg, #0f6e56, #e87b00)", color: "#fff" }}>E</div>
            <div style={{ fontSize: 19, fontWeight: 800 }}>
              <span style={{ color: "#b8a882" }}>Ezy</span>
              <span style={{ color: "#e87b00" }}>ERP</span>
            </div>
          </div>

          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
            {screen === "login" && (
              <>
                <div style={{ fontSize: 23, fontWeight: 700, marginBottom: 5, color: "#f0e8d8" }}>أهلًا بك في EzyERP</div>
                <div style={{ fontSize: 13, marginBottom: "1.8rem", lineHeight: 1.6, color: "#6a6050" }}>ابدأ تجربتك عبر تسجيل الدخول أو إنشاء حساب جديد.</div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", borderRadius: 12, padding: 5, marginBottom: "1.6rem", background: "#2a2018", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <button style={{ padding: 9, borderRadius: 8, fontSize: 14, fontWeight: 600, border: "none", background: "linear-gradient(135deg, #0f6e56, #e87b00)", color: "#fff" }}>تسجيل الدخول</button>
                  <button style={{ padding: 9, borderRadius: 8, fontSize: 14, fontWeight: 600, border: "none", background: "transparent", color: "#8a7e6e", cursor: "pointer" }} onClick={onRegister}>حساب جديد</button>
                </div>

                <div style={{ marginBottom: "1rem" }}>
                  <label style={{ fontSize: 12, fontWeight: 600, marginBottom: 7, display: "block", color: "#c8bfb0" }}>البريد الإلكتروني</label>
                  <input
                    style={darkInput}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") handleLogin(); }}
                    placeholder="your@company.com"
                    autoFocus
                  />
                </div>

                <div style={{ marginBottom: "0.8rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 7 }}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: "#c8bfb0" }}>كلمة المرور</label>
                    <button style={{ ...linkBtn, fontSize: 11, color: "#4dd9a8", fontWeight: 500 }} onClick={() => { setForgotEmail(email); setScreen("forgot"); setError(""); }}>
                      نسيت كلمة المرور؟
                    </button>
                  </div>
                  <input
                    style={darkInput}
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") handleLogin(); }}
                    placeholder="••••••••"
                  />
                </div>

                {error && <ErrorBox>{error}</ErrorBox>}

                <button
                  style={{ width: "100%", padding: 12, borderRadius: 10, fontSize: 15, fontWeight: 700, border: "none", cursor: "pointer", background: "linear-gradient(135deg, #0f6e56, #e87b00)", color: "#fff", boxShadow: "0 4px 14px rgba(232,123,0,0.25)", opacity: loading ? 0.7 : 1 }}
                  onClick={handleLogin}
                  disabled={loading}
                >
                  {loading ? "جارٍ التحقق..." : "دخول إلى حسابك"}
                </button>
              </>
            )}

            {screen === "2fa" && (
              <div style={cardStyle}>
                <div style={{ textAlign: "center", marginBottom: 20 }}>
                  <div style={{ fontSize: 40, marginBottom: 12 }}>🔐</div>
                  <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>التحقق الثنائي</div>
                  <div style={{ fontSize: 13, color: C.textMuted, marginBottom: 16 }}>أدخل الرمز المكون من 6 أرقام</div>
                  <input
                    style={{ ...S.input, textAlign: "center", fontSize: 24, letterSpacing: 8, direction: "ltr", width: "100%" }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={totpToken}
                    onChange={(e) => setTotpToken(e.target.value.replace(/\D/g, ""))}
                    onKeyDown={(e) => { if (e.key === "Enter") handleLogin(); }}
                    autoFocus
                    placeholder="000000"
                  />
                  <button style={{ ...linkBtn, marginTop: 8 }} onClick={() => { setScreen("login"); setTotpToken(""); setError(""); }}>
                    رجوع إلى تسجيل الدخول
                  </button>
                </div>
                {error && <ErrorBox>{error}</ErrorBox>}
                <button style={{ ...S.btn("primary"), width: "100%", padding: 12, fontSize: 14, border: "none", opacity: loading ? 0.7 : 1 }} onClick={handleLogin} disabled={loading}>
                  {loading ? "جارٍ التحقق..." : "تحقق"}
                </button>
              </div>
            )}

            {screen === "forgot" && (
              <div style={cardStyle}>
                <div style={{ textAlign: "center", marginBottom: 24 }}>
                  <div style={{ fontSize: 36, marginBottom: 10 }}>🔑</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: C.text }}>استعادة كلمة المرور</div>
                </div>
                {!resetResult ? (
                  <>
                    <div style={S.formGroup}>
                      <label style={S.label}>البريد الإلكتروني</label>
                      <input style={S.input} type="email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") handleForgot(); }} placeholder="your@company.com" autoFocus />
                    </div>
                    {error && <ErrorBox>{error}</ErrorBox>}
                    <button style={{ ...S.btn("primary"), width: "100%", padding: 12, fontSize: 14, border: "none", opacity: loading ? 0.7 : 1 }} onClick={handleForgot} disabled={loading}>
                      {loading ? "جارٍ الإرسال..." : "إرسال رابط الاستعادة"}
                    </button>
                  </>
                ) : (
                  <div style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 10, padding: 16, marginBottom: 16 }}>
                    <div style={{ fontSize: 13, color: "#166534", fontWeight: 700, marginBottom: 8 }}>✓ {resetResult.message}</div>
                    {resetResult.token && (
                      <>
                        <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 6 }}>رمز إعادة التعيين:</div>
                        <div style={{ fontFamily: "monospace", fontSize: 11, background: C.surfaceAlt, padding: "6px 10px", borderRadius: 6, wordBreak: "break-all", color: C.text, marginBottom: 10 }}>
                          {resetResult.token}
                        </div>
                        <button style={{ ...S.btn("outline"), fontSize: 11, padding: "6px 12px", width: "100%", marginBottom: 8 }} onClick={() => { setResetToken(resetResult.token!); setScreen("reset"); setError(""); }}>
                          إعادة تعيين كلمة المرور الآن
                        </button>
                      </>
                    )}
                  </div>
                )}
                <div style={{ textAlign: "center", marginTop: 12 }}>
                  <button style={linkBtn} onClick={goLogin}>رجوع إلى تسجيل الدخول</button>
                </div>
              </div>
            )}

            {screen === "reset" && (
              <div style={cardStyle}>
                {resetDone ? (
                  <div style={{ textAlign: "center" }}>
                    <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: C.text, marginBottom: 8 }}>تم تغيير كلمة المرور</div>
                    <button style={{ ...S.btn("primary"), border: "none", padding: "10px 28px" }} onClick={goLogin}>تسجيل الدخول</button>
                  </div>
                ) : (
                  <>
                    <div style={{ textAlign: "center", marginBottom: 24 }}>
                      <div style={{ fontSize: 36, marginBottom: 10 }}>🔒</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: C.text }}>كلمة مرور جديدة</div>
                    </div>
                    <div style={S.formGroup}>
                      <label style={S.label}>رمز إعادة التعيين</label>
                      <input style={{ ...S.input, direction: "ltr", fontFamily: "monospace", fontSize: 12 }} type="text" value={resetToken} onChange={(e) => setResetToken(e.target.value.trim())} placeholder="ألصق الرمز هنا" />
                    </div>
                    <div style={S.formGroup}>
                      <label style={S.label}>كلمة المرور الجديدة</label>
                      <input style={S.input} type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="8 أحرف على الأقل" autoFocus />
                    </div>
                    <div style={S.formGroup}>
                      <label style={S.label}>تأكيد كلمة المرور</label>
                      <input style={S.input} type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") handleReset(); }} placeholder="أعد كتابة كلمة المرور" />
                    </div>
                    {error && <ErrorBox>{error}</ErrorBox>}
                    <button style={{ ...S.btn("primary"), width: "100%", padding: 12, fontSize: 14, border: "none", opacity: loading ? 0.7 : 1 }} onClick={handleReset} disabled={loading}>
                      {loading ? "جارٍ التحديث..." : "حفظ كلمة المرور الجديدة"}
                    </button>
                    <div style={{ textAlign: "center", marginTop: 12 }}>
                      <button style={linkBtn} onClick={goLogin}>رجوع</button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          <div style={{ fontSize: 11, textAlign: "center", color: "#5a5040" }}>جميع الحقوق محفوظة · EzyERP</div>
        </div>
      </div>
    </div>
  );
}

function ErrorBox({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        background: "#FEF2F2",
        border: "1px solid #FECACA",
        borderRadius: 8,
        padding: "9px 12px",
        color: C.danger,
        fontSize: 12.5,
        marginBottom: 14,
        textAlign: "center",
        lineHeight: 1.5,
      }}
    >
      {children}
    </div>
  );
}
