import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { getContext } from "@/lib/server/context";

export const metadata = { title: "More" };

export default async function MorePage() {
  const { t } = await getContext();
  const links = [
    ["/shopping", "🛒", t("more.shopping")],
    ["/progress", "📈", t("more.progress")],
    ["/review", "🗓️", t("more.review")],
    ["/guides", "📚", t("more.guides")],
    ["/assistant", "💬", t("more.assistant")],
    ["/settings", "⚙️", t("more.settings")],
  ] as const;
  return (
    <>
      <PageHeader title={t("more.title")} />
      <ul className="divide-y divide-line rounded-2xl border border-line bg-card">
        {links.map(([href, icon, label]) => (
          <li key={href}>
            <Link href={href} className="flex min-h-14 items-center gap-3 px-4 py-3 text-lg hover:bg-brand-soft">
              <span aria-hidden>{icon}</span>
              <span className="flex-1">{label}</span>
              <span aria-hidden className="text-muted">›</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
