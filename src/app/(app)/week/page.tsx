import Link from "next/link";
import { regenerateAction } from "../actions";
import { Flash } from "@/components/flash";
import { MealCard } from "@/components/meal-card";
import { ConfirmSubmit } from "@/components/submit";
import { btn, Card, Chip, PageHeader } from "@/components/ui";
import { dayIndex } from "@/lib/engine/plan";
import { formatDate } from "@/lib/i18n";
import { ensureWeek, getCatalog } from "@/lib/server/app";
import { getContext } from "@/lib/server/context";

export const metadata = { title: "Week" };

export default async function WeekPage({ searchParams }: PageProps<"/week">) {
  const { subscriberId: sid, now, t, lang } = await getContext();
  const sp = await searchParams;
  const [week, cat] = await Promise.all([ensureWeek(sid, now), getCatalog()]);
  const today = dayIndex(now);
  return (
    <>
      <PageHeader
        title={t("week.title")}
        subtitle={
          <>
            {t("week.subtitle", { date: formatDate(week.weekStart, lang) })} · <span className="tabular">{t("week.generation", { n: week.generation })}</span>
          </>
        }
      />
      <Flash t={t} err={sp.err} />
      <Card className="mb-6">
        <p className="text-sm text-muted">{t("week.regenerateHelp")}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <form action={regenerateAction}>
            <input type="hidden" name="back" value="/week" />
            <ConfirmSubmit className={btn.primary} message={t("week.regenerateHelp")}>
              ↻ {t("week.regenerate")}
            </ConfirmSubmit>
          </form>
          <Link href="/shopping" className={btn.secondary}>
            🛒 {t("week.shoppingCta")}
          </Link>
        </div>
      </Card>
      <ol className="space-y-6">
        {Array.from({ length: 7 }, (_, d) => {
          const meals = week.items.filter((i) => i.day === d);
          const moves = week.moves.filter((m) => m.day === d);
          const past = d < today;
          return (
            <li key={d} aria-labelledby={`day-${d}`} className={past ? "opacity-70" : ""}>
              <h2 id={`day-${d}`} className="mb-2 flex items-center gap-2 text-xl font-semibold">
                {t(`day.${d}` as "day.0")}
                {d === today && <Chip tone="accent">{t("week.today")}</Chip>}
                {past && <Chip>{t("week.past")}</Chip>}
              </h2>
              <div className="space-y-2">
                {meals.map((m) => (
                  <MealCard key={m.id} item={m} recipe={cat.recipes.get(m.recipe_id)} previous={m.previous_recipe_id ? cat.recipes.get(m.previous_recipe_id) : undefined} t={t} lang={lang} back="/week" compact />
                ))}
                {moves.map((m) => (
                  <Link key={m.id} href={`/move/session/${m.id}`} className="flex min-h-11 items-center gap-2 rounded-xl border border-dashed border-line px-3 py-2 text-sm text-brand hover:bg-brand-soft">
                    {m.status === "done" ? "✓" : "◦"} {t("week.workout", { focus: t(`focus.${m.session.focus}`), min: m.session.estMin })}
                  </Link>
                ))}
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
