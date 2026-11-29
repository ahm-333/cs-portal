import type { Metadata, Viewport } from "next";
import { Cairo, Dancing_Script, Inter, JetBrains_Mono } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import { SITE_CONFIG } from "@/lib/config";
import { CloudSyncBridge } from "@/components/auth/CloudSyncBridge";
import { MotionEffects } from "@/components/layout/MotionEffects";
import { ToastProvider } from "@/components/layout/ToastProvider";
import { GlobalModalsHost } from "@/components/modals/GlobalModalsHost";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-cairo",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const dancingScript = Dancing_Script({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-signature",
  display: "swap",
});

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("cs_portal_theme");var isDark=t!=="light";document.documentElement.dataset.theme=isDark?"dark":"light";if(isDark){document.documentElement.classList.add("dark");}else{document.documentElement.classList.remove("dark");}}catch(e){}})();`;

function getSafeMetadataBase(): URL {
  try {
    return new URL(SITE_CONFIG.url);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: getSafeMetadataBase(),
  title: {
    default: "A² (A تربيع) — مساحة مذاكرة هندسية منظمة",
    template: "%s | A² — A تربيع",
  },
  description:
    "منصة A² (A تربيع) للمذاكرة المنظمة لطلبة الحاسبات والذكاء الاصطناعي — فيديوهات مرتبة، شرح مقروء بالأكواد والرسومات، ملخصات سريعة، وكويزات تثبيت مع حفظ تلقائي للتقدم.",
  keywords: [
    "A²",
    "A تربيع",
    "A2 Portal",
    "منصة A تربيع",
    "بوابة حاسبات",
    "حاسبات ومعلومات",
    "ذكاء اصطناعي",
    "جامعة الزقازيق",
    "علوم الحاسب",
    "هياكل البيانات",
    "نظم التشغيل",
    "نظم قواعد البيانات",
    "الرسوميات بالحاسب",
    "CS Portal",
    "Data Structures",
    "Operating Systems",
    "Database Systems",
    "Computer Graphics",
  ],
  authors: [{ name: "A² — Ahmed Amir" }],
  openGraph: {
    type: "website",
    locale: "ar_EG",
    alternateLocale: ["en_US"],
    url: SITE_CONFIG.url,
    siteName: "A² — A تربيع",
    title: "A² (A تربيع) — مساحة مذاكرة هندسية منظمة",
    description:
      "منصة A² (A تربيع) للمذاكرة المنظمة لطلبة الحاسبات والذكاء الاصطناعي — فيديوهات، شرح مقروء، ملخصات سريعة، وكويزات تثبيت في مكان واحد.",
  },
  twitter: {
    card: "summary_large_image",
    title: "A² (A تربيع) — مساحة مذاكرة هندسية منظمة",
    description:
      "منصة A² (A تربيع) للمذاكرة المنظمة لطلبة الحاسبات والذكاء الاصطناعي — فيديوهات، شرح مقروء، ملخصات سريعة، وكويزات تثبيت في مكان واحد.",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3eee4" },
    { media: "(prefers-color-scheme: dark)", color: "#090a0d" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      data-theme="dark"
      suppressHydrationWarning
      className={`dark ${cairo.variable} ${inter.variable} ${jetbrainsMono.variable} ${dancingScript.variable}`}
    >
      <head>
        {/* Static anti-flash theme bootstrap script — reads user preference before paint */}
        <script
          id="cs-portal-theme-init"
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] font-sans antialiased selection:bg-[var(--brand-soft)] selection:text-[var(--brand-soft-text)]">
        <MotionEffects />
        <ToastProvider>
          {children}
          <CloudSyncBridge />
          <GlobalModalsHost />
        </ToastProvider>
      </body>
    </html>
  );
}
