import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { Kanit } from "next/font/google";
import { Navbar } from "@/components/layout/Navbar";
import { TagMark } from "@/components/layout/Logo";
import { siteUrl } from "@/lib/site-url";
import { themeScript } from "@/lib/theme";
import "./globals.css";

// Kanit, the school website's font. One family covers Thai and Latin.
const kanit = Kanit({ variable: "--font-kanit", subsets: ["thai", "latin"], weight: ["300", "400", "500", "600", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()), // absolute base for the share image URL
  openGraph: { siteName: "FOUND IT", locale: "th_TH", type: "website" },
  title: { default: "FOUND IT", template: "%s · FOUND IT" },
  description: "ของหาย? เราช่วยพากลับได้ ระบบแจ้งของหายและของที่พบสำหรับโรงเรียน",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the theme script sets data-theme before React loads.
    <html lang="th" className={`${kanit.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* beforeInteractive: runs before first paint, so a dark page never flashes white */}
        <Script id="theme" strategy="beforeInteractive">{themeScript}</Script>
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 btn-secondary">
          ข้ามไปยังเนื้อหา
        </a>
        <Navbar />
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          {children}
        </main>
        <footer className="print:hidden border-t border-slate-200 bg-surface/60">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-center gap-3">
              <TagMark className="size-8" />
              <p className="leading-tight">
                <span className="block font-semibold text-slate-800">FOUND IT · ของหาย? เราช่วยพากลับได้</span>
                <span className="block">โรงเรียนสวนกุหลาบวิทยาลัย ธนบุรี · ห้องปกครอง</span>
              </p>
            </div>
            <nav aria-label="ข้อมูลทางกฎหมาย" className="flex gap-4">
              <Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-slate-800 hover:underline">นโยบายความเป็นส่วนตัว</Link>
              <Link href="/terms" className="inline-flex min-h-11 items-center hover:text-slate-800 hover:underline">ข้อกำหนดการใช้งาน</Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
