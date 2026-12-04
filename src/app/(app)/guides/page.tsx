import Link from "next/link";
import { CHALLENGES, GUIDES } from "../../../../content/guides";
import { challengeDayAction } from "../actions";
import { Flash } from "@/components/flash";
import { Submit } from "@/components/submit";
import { Notice, PageHeader, SectionTitle } from "@/components/ui";
import { challengeProgress } from "@/lib/server/app";
import { getContext } from "@/lib/server/context";

export const metadata = { title: "Guides" };

export default async function GuidesPage({ searchParams }: PageProps<"/guides">) {
  const { subscriberId: sid, t, lang } = await getContext();
  const sp = await searchParams;
  const done = await challengeProgress(sid);
  return (
    <>
      <PageHeader title={t("guides.title")} back={{ href: "/more", label: t("nav.more") }} />
      <Flash t={t} err={sp.err} />
      <SectionTitle>{t("guides.guides")}</SectionTitle>
      <ul className="grid gap-3 sm:grid-cols-2">
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <Link href={`/guides/${g.slug}`} className="block h-full rounded-2xl border border-line bg-card p-4 hover:border-brand/40">
              <h3 className="font-serif text-lg text-ink">{g.title[lang]}</h3>
              <p className="mt-1 text-sm text-muted">{g.summary[lang]}</p>
              <p className="mt-2 text-xs text-muted">{t("guides.minRead", { n: g.minutes })}</p>
            </Link>
          </li>
        ))}
      </ul>
      <SectionTitle>{t("guides.challenges")}</SectionTitle>
      <div className="space-y-4">
        {CHALLENGES.map((c) => {
          const mine = new Set(done.filter((d) => d.challenge_id === c.id).map((d) => d.day));
          return (
            <section key={c.id} aria-labelledby={`ch-${c.id}`} className="rounded-2xl border border-line bg-card p-4">
              <h3 id={`ch-${c.id}`} className="font-serif text-xl text-brand">
                {c.title[lang]}
              </h3>
              <p className="mt-1 text-sm text-muted">{c.summary[lang]}</p>
              <p className="mt-2 text-sm font-semibold tabular" role="status">
                {t("guides.progress", { done: mine.size, total: c.days.length })}
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-line" aria-hidden>
                <div className="h-full bg-accent" style={{ width: `${(mine.size / c.days.length) * 100}%` }} />
              </div>
              <ol className="mt-3 divide-y divide-line">
                {c.days.map((d, i) => {
                  const on = mine.has(i + 1);
                  return (
                    <li key={i}>
                      <form action={challengeDayAction}>
                        <input type="hidden" name="challengeId" value={c.id} />
                        <input type="hidden" name="day" value={i + 1} />
                        <input type="hidden" name="on" value={on ? "0" : "1"} />
                        <input type="hidden" name="back" value="/guides" />
                        <Submit className="flex min-h-12 w-full items-center gap-3 py-2 text-left" role="checkbox" aria-checked={on}>
                          <span aria-hidden className={`grid size-6 shrink-0 place-items-center rounded-md border-2 ${on ? "border-brand bg-brand text-white" : "border-line"}`}>
                            {on ? "✓" : ""}
                          </span>
                          <span>
                            <span className="text-xs font-semibold text-muted uppercase">{t("guides.day", { n: i + 1 })}</span>
                            <span className="block">{d[lang]}</span>
                          </span>
                        </Submit>
                      </form>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
      <div className="mt-6">
        <Notice tone="warn">{t("guides.disclaimer")}</Notice>
      </div>
    </>
  );
}
