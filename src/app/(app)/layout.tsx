import Link from "next/link";
import { brand } from "@/brand";
import { NavLinks } from "@/components/nav";
import { env } from "@/lib/server/env";
import { getContext } from "@/lib/server/context";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { t, lang } = await getContext();
  const items = [
    { href: "/today", label: t("nav.today"), icon: "sun" },
    { href: "/week", label: t("nav.week"), icon: "calendar" },
    { href: "/explore", label: t("nav.explore"), icon: "search" },
    { href: "/move", label: t("nav.move"), icon: "move" },
    { href: "/more", label: t("nav.more"), icon: "more" },
  ] as const;
  return (
    <div lang={lang} className="mx-auto flex min-h-dvh max-w-3xl flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-card focus:px-3 focus:py-2">
        {t("nav.skip")}
      </a>
      <header className="flex items-center justify-between px-4 pt-4 pb-1 sm:px-6">
        <Link href="/today" className="font-serif text-xl font-semibold text-brand">
          {brand.name}
        </Link>
        {env.demoEnabled && (
          <Link href="/demo" className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-[#7a3517]">
            {t("demo.badge")}
          </Link>
        )}
      </header>
      <main id="main" className="flex-1 px-4 pt-3 pb-28 sm:px-6">
        {children}
      </main>
      <nav aria-label={t("nav.main")} className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <NavLinks items={[...items]} />
      </nav>
    </div>
  );
}
