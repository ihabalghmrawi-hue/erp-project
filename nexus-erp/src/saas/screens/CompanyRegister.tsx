"use client";

import { useState, type CSSProperties } from "react";
import { SaaSDB } from "../saasDB";
import { TenantDB } from "../tenantDB";
import { PLANS, PlanId, Company } from "../types";
import { User } from "@/lib/db/database";

interface Props {
  onRegistered: (company: Company, user: User, token?: string) => void;
  onBack: () => void;
}

export function CompanyRegister({ onRegistered, onBack }: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedPlan, setSelectedPlan] = useState<PlanId>("trial");
  const [form, setForm] = useState({
    companyName: "",
    country: "SA",
    phone: "",
    ownerName: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!form.companyName || !form.email || !form.password || !form.ownerName) {
      setError("جميع الحقول المطلوبة يجب تعبئتها");
      return;
    }
    if (form.password.length < 6) {
      setError("كلمة المرور يجب أن تكون 6 أحرف على الأقل");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: form.companyName,
          email: form.email,
          password: form.password,
          ownerName: form.ownerName,
          phone: form.phone,
          country: form.country,
          planId: selectedPlan,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "حدث خطأ أثناء التسجيل");
        return;
      }

      const { company, user, tenantData, token } = data;
      const localSaaS = SaaSDB.get();
      if (!localSaaS.companies.some((item) => item.id === company.id)) {
        localSaaS.companies.push(company);
        SaaSDB.save();
      }

      if (tenantData) {
        TenantDB.load(company.id);
        Object.assign(TenantDB.get(), tenantData);
        TenantDB.save();
      }

      onRegistered(company, user, token);
    } catch {
      setError("تعذر الاتصال بالخادم، حاول مجددًا");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={pageStyle}>
      <div style={shellStyle}>
        <div style={heroStyle}>
          <div style={gridOverlayStyle} />
          <div style={glowStyle} />
          <div style={{ position: "relative", zIndex: 2 }}>
            <div style={{ width: 46, height: 46, borderRadius: 12, background: "linear-gradient(135deg, #0f6e56, #e87b00)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, marginBottom: 14 }}>E</div>
            <h1 style={{ fontSize: 32, lineHeight: 1.3, color: "#fff", marginBottom: 12 }}>ابدأ شركتك على EzyERP</h1>
            <p style={{ fontSize: 14, color: "rgba(255,255,255,0.68)", lineHeight: 1.9, maxWidth: 480 }}>
              أنشئ بيئة ERP سحابية متكاملة للمحاسبة، المبيعات، والمخزون خلال دقائق، مع تجربة قريبة من أنظمة المؤسسات الحديثة.
            </p>
          </div>
        </div>

        <div style={formPanelStyle}>
          <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 22 }}>
            {[1, 2].map((s) => (
              <div key={s} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 28, height: 28, borderRadius: "50%", background: step >= s ? "#e87b00" : "#3a3020", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700 }}>
                  {s}
                </div>
                <span style={{ fontSize: 12, color: step >= s ? "#f0e8d8" : "#8a7e6e" }}>
                  {s === 1 ? "اختيار الخطة" : "بيانات الشركة"}
                </span>
              </div>
            ))}
          </div>

          {step === 1 && (
            <>
              <h2 style={{ fontSize: 22, color: "#f0e8d8", marginBottom: 6 }}>اختر خطة الاشتراك</h2>
              <p style={{ fontSize: 13, color: "#6a6050", marginBottom: 16 }}>يمكنك الترقية أو التعديل لاحقًا من لوحة الإدارة.</p>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 18 }}>
                {Object.values(PLANS).map((plan) => {
                  const active = selectedPlan === plan.id;
                  return (
                    <button
                      key={plan.id}
                      onClick={() => setSelectedPlan(plan.id)}
                      style={{
                        textAlign: "right",
                        borderRadius: 14,
                        padding: 14,
                        border: `1px solid ${active ? "#e87b00" : "#3a3020"}`,
                        background: active ? "linear-gradient(135deg, rgba(15,110,86,0.2), rgba(232,123,0,0.12))" : "#1a130d",
                        color: "#f0e8d8",
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 6 }}>{plan.nameAr}</div>
                      <div style={{ fontSize: 18, fontWeight: 900, color: "#e87b00", marginBottom: 4 }}>
                        {plan.priceMonthly === 0 ? "مجاني" : `${plan.priceMonthly} ريال`}
                      </div>
                      <div style={{ fontSize: 11, color: "#a09080" }}>
                        {plan.limits.users === -1 ? "مستخدمون غير محدودين" : `حتى ${plan.limits.users} مستخدمين`}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <button style={ghostBtnStyle} onClick={onBack}>رجوع</button>
                <button style={primaryBtnStyle} onClick={() => setStep(2)}>متابعة</button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2 style={{ fontSize: 22, color: "#f0e8d8", marginBottom: 6 }}>بيانات الشركة والمدير</h2>
              <p style={{ fontSize: 13, color: "#6a6050", marginBottom: 16 }}>أدخل بياناتك الأساسية لإتمام إنشاء الحساب.</p>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                {[
                  { key: "companyName", label: "اسم الشركة *", type: "text" },
                  { key: "country", label: "الدولة *", type: "text" },
                  { key: "ownerName", label: "اسم المسؤول *", type: "text" },
                  { key: "phone", label: "رقم الهاتف", type: "tel" },
                  { key: "email", label: "البريد الإلكتروني *", type: "email" },
                  { key: "password", label: "كلمة المرور *", type: "password" },
                ].map((field) => (
                  <div key={field.key}>
                    <label style={labelStyle}>{field.label}</label>
                    <input
                      style={inputStyle}
                      type={field.type}
                      value={(form as Record<string, string>)[field.key]}
                      onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                      placeholder={field.label.replace(" *", "")}
                    />
                  </div>
                ))}
              </div>

              {error && <div style={errorStyle}>{error}</div>}

              <div style={{ marginTop: 14, marginBottom: 16, background: "rgba(15,110,86,0.16)", border: "1px solid rgba(77,217,168,0.35)", borderRadius: 10, padding: 12, fontSize: 12, color: "#9ef5d3", lineHeight: 1.7 }}>
                سيتم إنشاء حساب الشركة وتسجيل دخول المدير مباشرة مع فترة تجريبية أولية.
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <button style={ghostBtnStyle} onClick={() => setStep(1)}>رجوع</button>
                <button style={{ ...primaryBtnStyle, opacity: loading ? 0.7 : 1 }} onClick={handleRegister} disabled={loading}>
                  {loading ? "جارٍ الإنشاء..." : "إنشاء الحساب والبدء"}
                </button>
              </div>
            </>
          )}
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
  maxWidth: 1160,
  display: "grid",
  gridTemplateColumns: "minmax(320px,1fr) minmax(440px,580px)",
  borderRadius: 18,
  overflow: "hidden",
  boxShadow: "0 22px 70px rgba(0,0,0,0.35)",
  minHeight: 660,
};

const heroStyle: CSSProperties = {
  position: "relative",
  padding: "2rem",
  background: "linear-gradient(145deg, #0d4a42 0%, #0a3a32 50%, #062820 100%)",
  display: "flex",
  alignItems: "center",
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
  width: 340,
  height: 340,
  background: "radial-gradient(circle, rgba(14,160,120,0.14) 0%, transparent 70%)",
};

const formPanelStyle: CSSProperties = {
  background: "#130f09",
  padding: "2rem",
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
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

const primaryBtnStyle: CSSProperties = {
  padding: "10px 20px",
  borderRadius: 10,
  border: "none",
  cursor: "pointer",
  fontSize: 14,
  fontWeight: 700,
  background: "linear-gradient(135deg, #0f6e56, #e87b00)",
  color: "#fff",
};

const ghostBtnStyle: CSSProperties = {
  padding: "10px 20px",
  borderRadius: 10,
  border: "1px solid #3a3020",
  cursor: "pointer",
  fontSize: 14,
  fontWeight: 700,
  background: "transparent",
  color: "#c8bfb0",
};

const errorStyle: CSSProperties = {
  background: "#FEF2F2",
  border: "1px solid #FECACA",
  borderRadius: 8,
  padding: "9px 12px",
  color: "#DC2626",
  fontSize: 12.5,
  marginTop: 12,
  textAlign: "center",
  lineHeight: 1.5,
};
