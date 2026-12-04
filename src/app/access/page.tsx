import Link from "next/link";
import { brand } from "@/brand";
import { btn } from "@/components/ui";
import { translator } from "@/lib/i18n";
import { requestLang } from "@/lib/request-lang";
import { env } from "@/lib/server/env";
import { getViewer } from "@/lib/server/session";

export const metadata = { title: "Access" };

const STATUSES = ["pending", "expired", "link_invalid", "signed_out", "deleted", "none"] as const;

/** Where people land without an active subscription. Status always comes from the server. */
export default async function AccessPage({ searchParams }: PageProps<"/access">) {
  const sp = await searchParams;
  const t = translator(await requestLang());
  const v = await getViewer();
  // The query string can only pick a message; the actual decision is re-made from the server's view.
  let status: (typeof STATUSES)[number] = STATUSES.includes(sp.status as never) ? (sp.status as (typeof STATUSES)[number]) : "none";
  if (v) status = v.status === "active" ? "none" : v.status;
  const renew = (status === "expired") && env.subscriptionManageUrl;
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-12">
      <p className="font-serif text-3xl font-semibold text-brand">{brand.name}</p>
      <p className="mt-1 text-muted">{brand.tagline[(await requestLang())]}</p>
      <div className="mt-8 rounded-2xl border border-line bg-card p-5" role="status">
        <h1 className="text-xl font-semibold">{t("access.title")}</h1>
        <p className="mt-2">{t(`access.${status}`)}</p>
        {v?.status === "active" && (
          <Link href="/today" className={`${btn.primary} mt-4`}>
            {t("nav.today")} →
          </Link>
        )}
        {v && v.status !== "active" && (
          <a href="/api/account/export" className="mt-4 block text-sm font-semibold text-brand underline underline-offset-4">
            {t("settings.export")}
          </a>
        )}
        {renew && (
          <a href={env.subscriptionManageUrl} className={`${btn.primary} mt-4`} rel="noopener noreferrer">
            {t("access.renew")}
          </a>
        )}
      </div>
      <p className="mt-6 text-sm text-muted">{t("access.help")}</p>
      {env.demoEnabled && (
        <Link href="/demo" className="mt-6 text-sm font-semibold text-brand underline underline-offset-4">
          {t("demo.badge")} →
        </Link>
      )}
    </main>
  );
}
