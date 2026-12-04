import { reviewAction } from "../actions";
import { Flash } from "@/components/flash";
import { Submit } from "@/components/submit";
import { btn, Card, Notice, PageHeader, SectionTitle, label } from "@/components/ui";
import { dayIndex, weekStartOf } from "@/lib/engine/plan";
import { formatDate } from "@/lib/i18n";
import { getCatalog, weeklySummary } from "@/lib/server/app";
import { getContext } from "@/lib/server/context";

export const metadata = { title: "Weekly review" };

export default async function ReviewPage({ searchParams }: PageProps<"/review">) {
  const { subscriberId: sid, now, t, lang } = await getContext();
  const sp = await searchParams;
  // Default: on Sunday review this week; otherwise the previous week.
  const fallback = dayIndex(now) === 6 ? weekStartOf(now) : weekStartOf(new Date(now.getTime() - 7 * 86_400_000));
  const week = typeof sp.week === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.week) && sp.week <= weekStartOf(now) ? sp.week : fallback;
  const [sum, cat] = await Promise.all([weeklySummary(sid, week), getCatalog()]);
  const answers = (sum.review?.answers ?? {}) as { feel?: number; hard?: string };
  const applied = new Set(sum.review?.applied ?? []);
  const offered = sum.suggestions.filter((s) => !applied.has(s.key));
  const label_ = (key: string, patch: Record<string, unknown>) =>
    key === "shorter_cooking" ? t("review.s.shorter_cooking", { n: Number(patch.max_cook_min) }) : key === "more_workouts" || key === "fewer_workouts" ? t(`review.s.${key}`, { n: Number(patch.workouts_per_week) }) : t(`review.s.${key}` as "review.s.budget_goal");
  return (
    <>
      <PageHeader title={t("review.title")} subtitle={t("review.intro", { date: formatDate(week, lang) })} back={{ href: "/more", label: t("nav.more") }} />
      <Flash t={t} err={sp.err} ok={sp.msg === "done" ? t("review.done", { n: Number(sp.n) || 0 }) : null} />
      {sum.review && sp.msg !== "done" && (
        <div className="mb-4">
          <Notice>{t("review.already")}</Notice>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          [`${sum.mealsDone}/${sum.mealsTotal}`, t("review.meals")],
          [sum.skipped, t("review.skipped")],
          [sum.swaps, t("review.swaps")],
          [`${sum.movesDone}/${sum.movesTotal}`, t("review.moves")],
        ].map(([n, l]) => (
          <Card key={String(l)} className="text-center">
            <p className="font-serif text-2xl text-brand tabular">{n}</p>
            <p className="text-xs text-muted">{l}</p>
          </Card>
        ))}
      </div>
      {sum.topRecipes.length > 0 && (
        <p className="mt-4 text-sm text-muted">
          ✓ {sum.topRecipes.map((id) => cat.recipes.get(id)?.title[lang]).filter(Boolean).join(" · ")}
        </p>
      )}
      <form action={reviewAction} className="mt-6 space-y-5">
        <input type="hidden" name="weekStart" value={week} />
        <input type="hidden" name="back" value={`/review?week=${week}`} />
        <fieldset>
          <legend className={label}>{t("review.q.feel")}</legend>
          <div className="mt-2 flex gap-2">
            {["😣", "😕", "😐", "🙂", "😄"].map((e, i) => (
              <label key={i} className="grid size-12 cursor-pointer place-items-center rounded-full border border-line bg-card text-2xl has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-accent">
                <input type="radio" name="feel" value={i + 1} defaultChecked={answers.feel === i + 1} className="sr-only" aria-label={`${i + 1}/5`} />
                <span aria-hidden>{e}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className={label}>{t("review.q.hard")}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["time", "energy", "ingredients", "taste", "nothing"] as const).map((h) => (
              <label key={h} className="cursor-pointer rounded-full border border-line bg-card px-4 py-2 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:checked]:text-brand has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-accent">
                <input type="radio" name="hard" value={h} defaultChecked={answers.hard === h} className="sr-only" />
                {t(`review.hard.${h}`)}
              </label>
            ))}
          </div>
        </fieldset>
        <section>
          <SectionTitle>{t("review.suggestions")}</SectionTitle>
          {applied.size > 0 && <p className="mb-2 text-sm text-muted">{t("review.appliedAlready", { n: applied.size })}</p>}
          {offered.length === 0 ? (
            <p className="text-muted">{t("review.noSuggestions")}</p>
          ) : (
            <>
              <p className="-mt-2 mb-2 text-sm text-muted">{t("review.suggestionsHelp")}</p>
              <ul className="space-y-2">
                {offered.map((s) => (
                  <li key={s.key}>
                    <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-line bg-card px-3 py-2">
                      <input type="checkbox" name="accept" value={s.key} className="size-5 accent-[var(--brand)]" />
                      {label_(s.key, s.patch as Record<string, unknown>)}
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
        <Submit className={btn.primary}>{t("review.submit")}</Submit>
      </form>
    </>
  );
}
