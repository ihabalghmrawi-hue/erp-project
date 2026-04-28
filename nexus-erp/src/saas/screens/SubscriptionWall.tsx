"use client";

import { Company, PLANS } from "../types";
import { C, S } from "@/lib/engine/design";

interface Props {
  company: Company;
  onLogout: () => void;
}

export function SubscriptionWall({ company, onLogout }: Props) {
  const sub = company.subscription;
  const isSuspended = company.status === "suspended" || sub.status === "suspended";
  const plan = PLANS[sub.planId];

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top, rgba(220,38,38,0.08), transparent 30%), linear-gradient(135deg, #0F172A 0%, #1E293B 55%, #0F172A 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        direction: "rtl",
        padding: 20,
      }}
    >
      <div style={{ maxWidth: 520, width: "100%", textAlign: "center" }}>
        <div
          style={{
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.98), rgba(248,250,252,0.98))",
            borderRadius: 24,
            padding: 40,
            boxShadow: "0 28px 70px rgba(15,23,42,0.35)",
            border: `1px solid ${
              isSuspended ? "rgba(220,38,38,0.24)" : "rgba(217,119,6,0.28)"
            }`,
          }}
        >
          <div
            style={{
              width: 84,
              height: 84,
              margin: "0 auto 20px",
              borderRadius: 24,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: isSuspended
                ? "linear-gradient(135deg, #FEE2E2, #FCA5A5)"
                : "linear-gradient(135deg, #FEF3C7, #FDBA74)",
              fontSize: 40,
            }}
          >
            {isSuspended ? "🚫" : "⏰"}
          </div>

          <div style={{ fontSize: 24, fontWeight: 900, color: C.text, marginBottom: 12 }}>
            {isSuspended ? "تم تعليق الحساب" : "انتهى الاشتراك"}
          </div>

          <div style={{ fontSize: 14, color: C.textMuted, marginBottom: 28, lineHeight: 1.8 }}>
            {isSuspended
              ? "تم تعليق حسابك من قبل الإدارة. يرجى التواصل مع الدعم الفني لمعرفة السبب وإعادة تفعيل الحساب."
              : `انتهت صلاحية اشتراكك في خطة "${plan.nameAr}" بتاريخ ${new Date(
                  sub.endDate
                ).toLocaleDateString("ar-SA")}. يرجى التجديد للمتابعة في استخدام النظام.`}
          </div>

          <div
            style={{
              background: "linear-gradient(180deg, #F8FAFC, #EEF2FF)",
              borderRadius: 16,
              padding: 18,
              marginBottom: 28,
              textAlign: "right",
              border: `1px solid ${C.border}`,
            }}
          >
            <div style={{ fontSize: 13, color: C.textSec, display: "grid", gap: 8 }}>
              <div>
                <strong>الشركة:</strong> {company.name}
              </div>
              <div>
                <strong>الخطة:</strong> {plan.nameAr}
              </div>
              <div>
                <strong>تاريخ الانتهاء:</strong>{" "}
                {new Date(sub.endDate).toLocaleDateString("ar-SA")}
              </div>
              <div>
                <strong>رقم الاشتراك:</strong> {sub.id}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <a
              href="mailto:support@nexuserp.com?subject=تجديد الاشتراك"
              style={{
                ...S.btn("primary"),
                border: "none",
                textDecoration: "none",
                display: "block",
                textAlign: "center",
                padding: 12,
                fontSize: 14,
                boxShadow: "0 16px 26px rgba(37,99,235,0.18)",
              }}
            >
              📧 تواصل معنا لتجديد الاشتراك
            </a>
            <a
              href="https://wa.me/966500000000"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                ...S.btn("outline"),
                textDecoration: "none",
                display: "block",
                textAlign: "center",
                padding: 12,
                fontSize: 14,
                color: C.success,
                borderColor: C.success,
              }}
            >
              💬 واتساب: دعم فوري
            </a>
            <button
              style={{ ...S.btn("ghost"), fontSize: 13, border: "none", color: C.textMuted }}
              onClick={onLogout}
            >
              تسجيل الخروج
            </button>
          </div>
        </div>

        <div style={{ marginTop: 16, fontSize: 12, color: "rgba(255,255,255,0.68)" }}>
          BOB ERP · support@nexuserp.com
        </div>
      </div>
    </div>
  );
}
