import type { Metadata, Viewport } from "next";
import { requestLang } from "@/lib/request-lang";
import { brand } from "@/brand";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: brand.name, template: `%s · ${brand.name}` },
  description: brand.tagline.en,
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: brand.colors.brand,
};

const cssVars = {
  "--paper": brand.colors.paper,
  "--card": brand.colors.card,
  "--ink": brand.colors.ink,
  "--muted": brand.colors.muted,
  "--line": brand.colors.line,
  "--brand": brand.colors.brand,
  "--brand-soft": brand.colors.brandSoft,
  "--accent": brand.colors.accent,
  "--accent-soft": brand.colors.accentSoft,
  "--warn": brand.colors.warn,
  "--warn-soft": brand.colors.warnSoft,
} as React.CSSProperties;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const lang = await requestLang();
  return (
    <html lang={lang} style={cssVars} className="h-full antialiased">
      <body className="min-h-full bg-paper text-ink">{children}</body>
    </html>
  );
}
