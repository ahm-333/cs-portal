import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { FounderSignature } from "@/components/layout/BrandName";
import { Footer } from "@/components/layout/Footer";
import { SITE_CONFIG } from "@/lib/config";

export const metadata: Metadata = {
  title: "سياسة الخصوصية — Privacy Policy",
  description: `سياسة الخصوصية وحماية بيانات الطلاب في ${SITE_CONFIG.arabicName}.`,
};

export default function PrivacyPolicyPage() {
  return (
    <div dir="rtl" className="min-h-screen flex flex-col w-full">
      <header className="topbar-shell sticky top-0 z-40">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 min-w-0 group"
            aria-label="منصة A² — Eng. Ahmed Amir"
          >
            <BrandLogo size="sm" />
            <span
              className="hidden sm:inline-block w-px h-4 shrink-0"
              style={{ background: "var(--border-strong)" }}
              aria-hidden="true"
            />
            <FounderSignature size="sm" className="hidden sm:inline-flex" />
          </Link>

          <Link
            href="/courses"
            className="px-3.5 min-h-[38px] rounded-xl border text-[12px] font-bold inline-flex items-center gap-1.5 transition-colors hover:opacity-85"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-soft)",
              color: "var(--text-primary)",
            }}
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>المقررات</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-[820px] w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
        <div className="surface-card rounded-3xl p-6 sm:p-9 space-y-6">
          <div className="space-y-2">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-extrabold"
              style={{
                background: "var(--brand-soft)",
                color: "var(--brand-soft-text)",
              }}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>سياسة الخصوصية · Privacy Policy</span>
            </span>
            <h1
              className="text-2xl sm:text-3xl font-black tracking-tight"
              style={{ color: "var(--text-primary)" }}
            >
              سياسة الخصوصية وحماية البيانات — منصة A²
            </h1>
            <p
              className="text-[13px] leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              نحترم خصوصية طلابنا ونلتزم بحماية بياناتك الشخصية واستخدامها فقط
              لتقديم تجربة مذاكرة منظمة وآمنة.
            </p>
          </div>

          <section className="space-y-2 text-[13.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            <h2 className="text-[15px] font-black" style={{ color: "var(--text-primary)" }}>
              1. البيانات التي نجمعها
            </h2>
            <p>
              عند إنشاء حساب أو تسجيل الدخول عبر Google، نحصل فقط على البيانات
              الأساسية اللازمة لتشغيل حسابك: الاسم، البريد الإلكتروني، صورة
              الحساب (إن وجدت)، ورقم الموبايل والفرقة والقسم التي تدخلها بنفسك،
              بالإضافة إلى تقدمك الدراسي (الدروس المكتملة، نتائج الكويزات،
              الملاحظات، وبنك الأخطاء).
            </p>
          </section>

          <section className="space-y-2 text-[13.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            <h2 className="text-[15px] font-black" style={{ color: "var(--text-primary)" }}>
              2. كيف نستخدم بياناتك
            </h2>
            <p>
              تُستخدم البيانات حصرياً لمزامنة تقدمك وملاحظاتك عبر أجهزتك،
              تفعيل اشتراكاتك في المواد الدراسية، وحماية حسابك من الاستخدام غير
              المصرح به. لا نبيع أو نشارك بياناتك مع أي جهة تسويقية خارجية.
            </p>
          </section>

          <section className="space-y-2 text-[13.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            <h2 className="text-[15px] font-black" style={{ color: "var(--text-primary)" }}>
              3. حذف البيانات والتواصل
            </h2>
            <p>
              يمكنك في أي وقت طلب تحديث أو حذف حسابك وبياناتك بالكامل بالتواصل
              مع إدارة المنصة من خلال نموذج التواصل داخل الموقع أو عبر البريد
              الإلكتروني الخاص بالمطور.
            </p>
          </section>

          <section
            dir="ltr"
            className="pt-4 border-t space-y-2 text-[12.5px] leading-relaxed text-left"
            style={{
              borderColor: "var(--border-soft)",
              color: "var(--text-muted)",
            }}
          >
            <h2 className="text-[13.5px] font-extrabold" style={{ color: "var(--text-primary)" }}>
              English Summary (Google OAuth Data Use)
            </h2>
            <p>
              A² Portal uses Google Sign-In solely to authenticate students via
              basic profile scopes (<code>openid</code>, <code>email</code>,{" "}
              <code>profile</code>). We store your name, verified email address,
              profile picture, and course progress securely to synchronize your
              learning workspace. We never sell or share user data with third
              parties.
            </p>
          </section>
        </div>
      </main>

      <Footer variant="compact" />
    </div>
  );
}
