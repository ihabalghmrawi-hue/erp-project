"use client";

import { useState } from "react";
import { SaaSDB } from "../saasDB";
import { TenantDB } from "../tenantDB";
import { PLANS, PlanId, Company } from "../types";
import { User } from "@/lib/db/database";
import { C, S } from "@/lib/engine/design";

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
      setError("حدث خطأ في الاتصال بالخادم، حاول مجدداً");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top right, rgba(37,99,235,0.12), transparent 26%), linear-gradient(135deg, #F8FAFC 0%, #E2E8F0 55%, #F8FAFC 100%)",
        overflowY: "auto",
        direction: "rtl",
        padding: "32px 16px 48px",
      }}
    >
      <div style={{ maxWidth: 920, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 64,
              height: 64,
              borderRadius: 18,
              marginBottom: 12,
              background: "linear-gradient(135deg, #0F172A 0%, #2563EB 100%)",
              boxShadow: "0 18px 40px rgba(37,99,235,0.18)",
              color: "#fff",
              fontSize: 30,
            }}
          >
            ◫
          </div>
          <div style={{ fontSize: 28, fontWeight: 900, color: "#0F172A" }}>
            Nexus ERP Cloud
          </div>
          <div
            style={{
              fontSize: 13,
              color: C.textMuted,
              marginTop: 6,
              lineHeight: 1.7,
              maxWidth: 560,
              marginInline: "auto",
            }}
          >
            مساحة تشغيل واحدة تجمع الاشتراك السحابي مع النظام المحاسبي والمخزون
            والمبيعات في تجربة أقرب للأنظمة المؤسسية الحديثة.
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 28 }}>
          {[1, 2].map((s) => (
            <div key={s} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: "50%",
                  background: step >= s ? C.accent : C.border,
                  color: step >= s ? "#fff" : C.textMuted,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                {s}
              </div>
              <span style={{ fontSize: 12, color: step >= s ? C.accent : C.textMuted }}>
                {s === 1 ? "اختر الخطة" : "بيانات الشركة"}
              </span>
              {s < 2 && <span style={{ color: C.border, fontSize: 18 }}>‹</span>}
            </div>
          ))}
        </div>

        {step === 1 && (
          <div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: 16,
                marginBottom: 24,
              }}
            >
              {Object.values(PLANS).map((plan) => (
                <div
                  key={plan.id}
                  onClick={() => setSelectedPlan(plan.id)}
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(255,255,255,0.98), rgba(248,250,252,0.98))",
                    borderRadius: 18,
                    padding: 24,
                    cursor: "pointer",
                    border: `2px solid ${selectedPlan === plan.id ? C.accent : C.border}`,
                    boxShadow:
                      selectedPlan === plan.id
                        ? "0 24px 44px rgba(37,99,235,0.16)"
                        : "0 12px 30px rgba(15,23,42,0.06)",
                    transition: "all 0.15s",
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      insetInlineStart: 0,
                      insetInlineEnd: 0,
                      top: 0,
                      height: 4,
                      background:
                        selectedPlan === plan.id
                          ? "linear-gradient(90deg, #2563EB, #0F172A)"
                          : "transparent",
                    }}
                  />
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      marginBottom: 12,
                    }}
                  >
                    <div style={{ fontWeight: 800, fontSize: 16, color: C.text }}>
                      {plan.nameAr}
                    </div>
                    {plan.id === "trial" && (
                      <span
                        style={{
                          background: C.warningLight,
                          color: C.warning,
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: 20,
                        }}
                      >
                        مجاني
                      </span>
                    )}
                    {plan.id === "pro" && (
                      <span
                        style={{
                          background: C.purpleLight,
                          color: C.purple,
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: 20,
                        }}
                      >
                        الأكثر شيوعاً
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: C.accent, marginBottom: 4 }}>
                    {plan.priceMonthly === 0 ? "مجاني" : `${plan.priceMonthly} ريال`}
                    {plan.priceMonthly > 0 && (
                      <span style={{ fontSize: 12, fontWeight: 400, color: C.textMuted }}>
                        /شهر
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 14 }}>
                    {plan.limits.users === -1
                      ? "مستخدمون غير محدودون"
                      : `حتى ${plan.limits.users} مستخدمين`}{" "}
                    ·{" "}
                    {plan.limits.invoicesPerMonth === -1
                      ? "فواتير غير محدودة"
                      : `${plan.limits.invoicesPerMonth} فاتورة/شهر`}
                  </div>
                  <div style={{ display: "grid", gap: 6 }}>
                    {plan.features.slice(0, 3).map((feature) => (
                      <div key={feature} style={{ fontSize: 12, color: C.textSec }}>
                        ✓ {feature}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <button style={{ ...S.btn("outline") }} onClick={onBack}>
                ← رجوع
              </button>
              <button
                style={{ ...S.btn("primary"), border: "none", padding: "10px 32px" }}
                onClick={() => setStep(2)}
              >
                متابعة ←
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div
            style={{
              background:
                "linear-gradient(180deg, rgba(255,255,255,0.98), rgba(248,250,252,0.98))",
              borderRadius: 20,
              padding: 36,
              boxShadow: "0 24px 48px rgba(15,23,42,0.08)",
              border: `1px solid ${C.border}`,
            }}
          >
            <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 24, color: C.text }}>
              بيانات الشركة والمدير
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              {[
                { key: "companyName", label: "اسم الشركة *", type: "text" },
                { key: "country", label: "الدولة *", type: "text" },
                { key: "ownerName", label: "اسم المسؤول *", type: "text" },
                { key: "phone", label: "رقم الهاتف", type: "tel" },
                { key: "email", label: "البريد الإلكتروني *", type: "email" },
                { key: "password", label: "كلمة المرور *", type: "password" },
              ].map((field) => (
                <div key={field.key} style={S.formGroup}>
                  <label style={S.label}>{field.label}</label>
                  <input
                    style={S.input}
                    type={field.type}
                    value={(form as Record<string, string>)[field.key]}
                    onChange={(e) =>
                      setForm({ ...form, [field.key]: e.target.value })
                    }
                    placeholder={field.label.replace(" *", "")}
                  />
                </div>
              ))}
            </div>

            {error && (
              <div style={{ color: C.danger, fontSize: 12, marginBottom: 12, textAlign: "center" }}>
                {error}
              </div>
            )}

            <div
              style={{
                background: "linear-gradient(135deg, #ECFDF5, #F0FDF4)",
                borderRadius: 12,
                padding: 14,
                marginBottom: 20,
                fontSize: 12,
                color: C.success,
                border: "1px solid rgba(5,150,105,0.18)",
              }}
            >
              ✓ بعد الإكمال سيتم إنشاء الشركة وتسجيل دخول المدير مباشرة مع فترة
              تجريبية لمدة 14 يوم دون الحاجة إلى بطاقة ائتمانية.
            </div>

            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <button style={{ ...S.btn("outline") }} onClick={() => setStep(1)}>
                ← رجوع
              </button>
              <button
                style={{
                  ...S.btn("primary"),
                  border: "none",
                  padding: "10px 32px",
                  opacity: loading ? 0.7 : 1,
                }}
                onClick={handleRegister}
                disabled={loading}
              >
                {loading ? "جارٍ الإنشاء..." : "إنشاء الحساب والبدء →"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
