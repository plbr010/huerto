import Link from "next/link";
import { GENTLE_SESSIONS } from "../../../../content/gentle";
import { Flash } from "@/components/flash";
import { MovementCard } from "@/components/movement-card";
import { btn, Chip, Notice, PageHeader, SectionTitle } from "@/components/ui";
import { exerciseAllowed } from "@/lib/engine/movement";
import { ensureWeek, getCatalog, toMovePrefs } from "@/lib/server/app";
import { getContext } from "@/lib/server/context";

export const metadata = { title: "Move" };

export default async function MovePage({ searchParams }: PageProps<"/move">) {
  const { subscriberId: sid, now, profile, t, lang } = await getContext();
  const sp = await searchParams;
  const [week, cat] = await Promise.all([ensureWeek(sid, now), getCatalog()]);
  const allowed = [...cat.exercises.values()].filter((e) => exerciseAllowed(e, toMovePrefs(profile))).length;
  return (
    <>
      <PageHeader
        title={t("move.title")}
        subtitle={`${t(`level.${profile.fitness_level}`)} · ${t(`impact.${profile.max_impact}`)} · ${t("settings.perWeek")}: ${profile.workouts_per_week}`}
      />
      <Flash t={t} err={sp.err} />
      <Notice tone="warn">{t("move.safety")}</Notice>
      <SectionTitle>{t("move.thisWeek")}</SectionTitle>
      {week.moves.length === 0 ? (
        <p className="text-muted">{t("move.none")}</p>
      ) : (
        <div className="space-y-3">
          {week.moves.map((m) => (
            <MovementCard key={m.id} move={m} t={t} showDay />
          ))}
        </div>
      )}
      <SectionTitle id="gentle">{t("move.gentle")}</SectionTitle>
      <p className="-mt-2 mb-3 text-sm text-muted">{t("move.gentleHelp")}</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {GENTLE_SESSIONS.map((g) => (
          <li key={g.id}>
            <Link href={`/move/gentle/${g.id}`} className="block h-full rounded-2xl border border-line bg-card p-4 hover:border-brand/40">
              <Chip tone={g.kind === "yoga" ? "brand" : g.kind === "recovery" ? "accent" : "plain"}>{t(`gentle.${g.kind}`)}</Chip>
              <h3 className="mt-2 font-serif text-lg text-ink">{g.title[lang]}</h3>
              <p className="text-sm text-muted">
                {t("common.min", { n: g.minutes })} · {g.intro[lang]}
              </p>
            </Link>
          </li>
        ))}
      </ul>
      <SectionTitle>{t("move.library")}</SectionTitle>
      <p className="text-sm text-muted">{t("move.libraryHelp", { n: allowed })}</p>
      <Link href="/move/library" className={`${btn.secondary} mt-3`}>
        {t("common.seeAll")} →
      </Link>
    </>
  );
}
