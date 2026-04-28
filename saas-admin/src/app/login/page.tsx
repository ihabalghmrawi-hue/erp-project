"use client";

import { useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    if (!email || !password) {
      setError("أدخل البريد وكلمة المرور");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "بيانات الدخول غير صحيحة");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("تعذّر الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={pageStyle}>
      <div style={shellStyle}>
        <div style={promoStyle}>
          <div style={gridOverlayStyle} />
          <div style={glowStyle} />
          <div style={{ position: "relative", zIndex: 2, marginTop: 320 }}>
            <h1 style={{ fontSize: 30, lineHeight: 1.35, color: "#fff", marginBottom: 10 }}>
              إدارة مركزية لشبكة العملاء والشركات
            </h1>
            <p style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(255,255,255,0.6)", maxWidth: 420 }}>
              لوحة SaaS Admin تمنحك تحكمًا مباشرًا في الشركات، الاشتراكات، والصلاحيات من مكان واحد.
            </p>
          </div>
        </div>

        <div style={formPanelStyle}>
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <div style={logoMarkStyle}>A</div>
            <div style={{ fontSize: 19, fontWeight: 800 }}>
              <span style={{ color: "#b8a882" }}>SaaS</span>
              <span style={{ color: "#e87b00" }}>Admin</span>
            </div>
          </div>

          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <h2 style={{ fontSize: 23, color: "#f0e8d8", marginBottom: 5 }}>دخول المدير العام</h2>
            <p style={{ fontSize: 13, color: "#6a6050", marginBottom: "1.8rem", lineHeight: 1.6 }}>
              سجّل الدخول لإدارة المشتركين والشركات من لوحة التحكم.
            </p>

            <div style={{ marginBottom: "1rem" }}>
              <label style={labelStyle}>البريد الإلكتروني</label>
              <input
                style={inputStyle}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handle()}
                placeholder="admin@domain.com"
                autoFocus
              />
            </div>

            <div style={{ marginBottom: "1rem" }}>
              <label style={labelStyle}>كلمة المرور</label>
              <input
                style={inputStyle}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handle()}
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div style={errorStyle}>
                {error}
              </div>
            )}

            <button
              onClick={handle}
              disabled={loading}
              style={{
                width: "100%",
                padding: 12,
                borderRadius: 10,
                border: "none",
                cursor: loading ? "not-allowed" : "pointer",
                fontSize: 15,
                fontWeight: 700,
                background: "linear-gradient(135deg, #0f6e56, #e87b00)",
                color: "#fff",
                boxShadow: "0 4px 14px rgba(232,123,0,0.25)",
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading ? "جارٍ التحقق..." : "دخول إلى لوحة الإدارة"}
            </button>
          </div>

          <div style={{ fontSize: 11, textAlign: "center", color: "#5a5040" }}>
            جميع الحقوق محفوظة · SaaS Admin
          </div>
        </div>
      </div>
    </div>
  );
}

const pageStyle: CSSProperties = {
  minHeight: "100vh",
  background: "#130f09",
  direction: "rtl",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 16,
};

const shellStyle: CSSProperties = {
  width: "100%",
  maxWidth: 1040,
  display: "grid",
  gridTemplateColumns: "minmax(300px,1fr) minmax(340px,460px)",
  borderRadius: 18,
  overflow: "hidden",
  boxShadow: "0 22px 70px rgba(0,0,0,0.35)",
};

const promoStyle: CSSProperties = {
  position: "relative",
  padding: "2rem",
  minHeight: 580,
  background: "linear-gradient(145deg, #0d4a42 0%, #0a3a32 50%, #062820 100%)",
};

const gridOverlayStyle: CSSProperties = {
  position: "absolute",
  inset: 0,
  backgroundImage:
    "linear-gradient(rgba(255,255,255,0.028) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.028) 1px, transparent 1px)",
  backgroundSize: "36px 36px",
};

const glowStyle: CSSProperties = {
  position: "absolute",
  top: "35%",
  left: "50%",
  transform: "translate(-50%,-50%)",
  width: 320,
  height: 320,
  background: "radial-gradient(circle, rgba(14,160,120,0.14) 0%, transparent 70%)",
};

const formPanelStyle: CSSProperties = {
  padding: "2.2rem 2.4rem",
  display: "flex",
  flexDirection: "column",
  minHeight: 580,
  background: "#130f09",
};

const logoMarkStyle: CSSProperties = {
  width: 36,
  height: 36,
  borderRadius: 10,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontWeight: 800,
  fontSize: 15,
  color: "#fff",
  background: "linear-gradient(135deg, #0f6e56, #e87b00)",
};

const labelStyle: CSSProperties = {
  fontSize: 12,
  fontWeight: 600,
  marginBottom: 7,
  display: "block",
  color: "#c8bfb0",
};

const inputStyle: CSSProperties = {
  width: "100%",
  borderRadius: 10,
  padding: "11px 14px",
  fontSize: 14,
  outline: "none",
  background: "#1e1610",
  border: "1px solid #3a3020",
  color: "#f0e8d8",
};

const errorStyle: CSSProperties = {
  background: "#FEF2F2",
  border: "1px solid #FECACA",
  borderRadius: 8,
  padding: "9px 12px",
  color: "#DC2626",
  fontSize: 12.5,
  marginBottom: 14,
  textAlign: "center",
  lineHeight: 1.5,
};
