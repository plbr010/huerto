import Link from "next/link";
import { redirect } from "next/navigation";
import { Flash } from "@/components/flash";
import { MealCard } from "@/components/meal-card";
import { MovementCard } from "@/components/movement-card";
import { Reminders } from "@/components/reminders";
import { btn, Card, Notice, PageHeader, SectionTitle } from "@/components/ui";
import { dayIndex } from "@/lib/engine/plan";
import { formatDate } from "@/lib/i18n";
import { ensureWeek, getCatalog, reminderState, trackEvent } from "@/lib/server/app";
import { getContext } from "@/lib/server/context";

export const metadata = { title: "Today" };

export default async function TodayPage({ searchParams }: PageProps<"/today">) {
  const { subscriberId: sid, now, profile, t, lang } = await getContext();
  if (!profile.onboarded_at) redirect("/welcome");
  const sp = await searchParams;
  const [week, cat, rem] = await Promise.all([ensureWeek(sid, now), getCatalog(), reminderState(sid, now)]);
  await trackEvent(sid, "app_opened");
  const d = dayIndex(now);
  const meals = week.items.filter((i) => i.day === d);
  const moves = week.moves.filter((m) => m.day === d);
  const missingSlots = profile.meal_slots.filter((s) => !meals.some((m) => m.slot === s));
  const allDone = meals.length > 0 && meals.every((m) => m.status !== "planned") && moves.every((m) => m.status === "done");

  const nudges = [];
  if (rem.reviewWeek) nudges.push({ key: `review-${rem.reviewWeek}`, text: t("remind.review"), href: `/review?week=${rem.reviewWeek}`, cta: t("remind.reviewCta") });
  if (profile.reminders?.enabled) {
    if (meals.some((m) => m.status === "planned")) nudges.push({ key: "cook", text: t("remind.cook", { time: profile.reminders.time }), after: profile.reminders.time });
    if (!rem.checkedInToday) nudges.push({ key: "checkin", text: t("remind.checkin"), href: "/progress#checkin", cta: t("today.checkinCta"), after: profile.reminders.time });
  }

  return (
    <>
      <PageHeader title={t("today.greeting")} subtitle={formatDate(now, lang, { weekday: "long", day: "numeric", month: "long" })} />
      <Flash t={t} err={sp.err} />
      <Reminders nudges={nudges} dismissLabel={t("remind.dismiss")} />
      {allDone && (
        <div className="mb-4">
          <Notice role="status">{t("today.allDone")}</Notice>
        </div>
      )}

      <SectionTitle>{t("today.meals")}</SectionTitle>
      <div className="space-y-3">
        {meals.length === 0 && missingSlots.length === 0 && <p className="text-muted">{t("today.noMeals")}</p>}
        {meals.map((m) => (
          <MealCard key={m.id} item={m} recipe={cat.recipes.get(m.recipe_id)} previous={m.previous_recipe_id ? cat.recipes.get(m.previous_recipe_id) : undefined} t={t} lang={lang} back="/today" />
        ))}
        {missingSlots.map((s) => (
          <Notice key={s} tone="warn">
            <strong>{t(`slot.${s}`)}:</strong> {t("today.emptySlot")}
          </Notice>
        ))}
      </div>

      <SectionTitle>{t("today.movement")}</SectionTitle>
      {moves.length ? (
        <div className="space-y-3">
          {moves.map((m) => (
            <MovementCard key={m.id} move={m} t={t} />
          ))}
        </div>
      ) : (
        <Card>
          <p className="text-muted">{t("today.restDay")}</p>
          <Link href="/move#gentle" className={`${btn.secondary} mt-3`}>
            {t("move.gentle")}
          </Link>
        </Card>
      )}

      <div className="mt-7 grid gap-3 sm:grid-cols-3">
        <Link href="/shopping" className={btn.secondary}>
          🛒 {t("today.shopping")}
        </Link>
        <Link href="/progress#checkin" className={btn.secondary}>
          {t("today.checkinCta")}
        </Link>
        <Link href="/assistant" className={btn.secondary}>
          {t("today.askAssistant")}
        </Link>
      </div>
    </>
  );
}
