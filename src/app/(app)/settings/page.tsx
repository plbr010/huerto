import Link from "next/link";
import { AISLES, ALLERGENS, INGREDIENTS } from "../../../../content/source/ingredients";
import { EQUIPMENT, MEAL_SLOTS } from "../../../../content/schema";
import { confirmDislikeAction, deleteAccountAction, dismissInferenceAction, hideAction, savePrefsAction } from "../actions";
import { CheckGroup } from "@/components/check-group";
import { Flash } from "@/components/flash";
import { Submit } from "@/components/submit";
import { btn, field, label, Notice, PageHeader, SectionTitle } from "@/components/ui";
import { ingredientName } from "@/lib/format";
import { formatDate, tKey } from "@/lib/i18n";
import { getCatalog, hiddenRecipes, inferences } from "@/lib/server/app";
import { getContext } from "@/lib/server/context";
import { env } from "@/lib/server/env";

export const metadata = { title: "Preferences" };

const CUISINES = ["mediterranean", "spanish", "italian", "french", "north_african", "levantine", "middle_eastern", "ethiopian", "west_african", "south_asian", "southeast_asian", "east_asian", "japanese", "korean", "mexican", "american", "nordic"];
const GOALS = ["eat_more_plants", "energy", "weight", "save_time", "save_money", "move_more", "sleep", "digestion"] as const;

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  const { subscriberId: sid, now, profile: p, t, lang, currentPeriodEnd } = await getContext();
  const sp = await searchParams;
  const [inf, hidden, cat] = await Promise.all([inferences(sid, now), hiddenRecipes(sid), getCatalog()]);
  const manageUrl = env.subscriptionManageUrl;
  const byAisle = AISLES.map((a) => ({ aisle: a, items: INGREDIENTS.filter((i) => i.aisle === a && !i.staple).sort((x, y) => x[lang].localeCompare(y[lang])) })).filter((g) => g.items.length);
  return (
    <>
      <PageHeader title={t("settings.title")} back={{ href: "/more", label: t("nav.more") }} />
      <Flash t={t} err={sp.err} ok={sp.msg === "saved" ? t("settings.saved") : null} />
      {p.source === "quiz" && (
        <div className="mb-4">
          <Notice>{t("settings.source.quiz")}</Notice>
        </div>
      )}

      <SectionTitle id="food">{t("settings.food")}</SectionTitle>
      <form action={savePrefsAction} className="space-y-5 rounded-2xl border border-line bg-card p-4">
        <input type="hidden" name="section" value="food" />
        <CheckGroup type="radio" name="diet" legend={t("settings.diet")} options={(["vegan", "vegetarian", "mostly_plant"] as const).map((d) => ({ value: d, label: t(`diet.${d}`) }))} selected={[p.diet]} />
        <CheckGroup name="allergens" legend={t("settings.allergens")} help={t("settings.allergensHelp")} options={ALLERGENS.map((a) => ({ value: a, label: t(`allergen.${a}`) }))} selected={p.allergens} />
        <fieldset>
          <legend className={label}>{t("settings.excluded")}</legend>
          <p className="text-sm text-muted">{t("settings.excludedHelp")}</p>
          {p.excluded_ingredients.length > 0 && <p className="mt-1 text-sm">{p.excluded_ingredients.map((i) => ingredientName(i, lang)).join(", ")}</p>}
          <details className="mt-2">
            <summary className="cursor-pointer text-sm font-semibold text-brand">{t("common.seeAll")}</summary>
            {byAisle.map((g) => (
              <div key={g.aisle} className="mt-3">
                <p className="text-xs font-semibold text-muted uppercase">{tKey(t, `aisle.${g.aisle}`)}</p>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  {g.items.map((i) => (
                    <label key={i.id} className="inline-flex min-h-9 items-center gap-2 text-sm">
                      <input type="checkbox" name="excluded" value={i.id} defaultChecked={p.excluded_ingredients.includes(i.id)} className="size-4 accent-[var(--brand)]" />
                      {i[lang]}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </details>
        </fieldset>
        <CheckGroup name="meal_slots" legend={t("settings.slots")} options={MEAL_SLOTS.map((s) => ({ value: s, label: t(`slot.${s}`) }))} selected={p.meal_slots} />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="max_cook_min" className={label}>{t("settings.maxCook")}</label>
            <input id="max_cook_min" name="max_cook_min" type="number" min={10} max={120} step={5} defaultValue={p.max_cook_min} className={field} />
          </div>
          <div>
            <label htmlFor="household" className={label}>{t("settings.household")}</label>
            <input id="household" name="household" type="number" min={1} max={8} defaultValue={p.household} className={field} />
          </div>
        </div>
        <CheckGroup name="goals" legend={t("settings.goals")} options={GOALS.map((g) => ({ value: g, label: t(`goal.${g}`) }))} selected={p.goals} />
        <CheckGroup name="flavors" legend={t("settings.flavors")} options={[...CUISINES.map((c) => ({ value: c, label: tKey(t, `cuisine.${c}`) })), { value: "spicy", label: t("tag.spicy") }]} selected={p.flavor_likes} />
        <Submit className={btn.primary}>{t("common.save")}</Submit>
      </form>

      <SectionTitle id="move">{t("settings.movement")}</SectionTitle>
      <form action={savePrefsAction} className="space-y-5 rounded-2xl border border-line bg-card p-4">
        <input type="hidden" name="section" value="move" />
        <CheckGroup type="radio" name="fitness_level" legend={t("settings.level")} options={(["beginner", "intermediate", "advanced"] as const).map((l) => ({ value: l, label: t(`level.${l}`) }))} selected={[p.fitness_level]} />
        <CheckGroup type="radio" name="max_impact" legend={t("settings.impact")} options={(["none", "low", "moderate", "high"] as const).map((l) => ({ value: l, label: t(`impact.${l}`) }))} selected={[p.max_impact]} />
        <CheckGroup name="equipment" legend={t("settings.equipment")} options={EQUIPMENT.filter((e) => e !== "none").map((e) => ({ value: e, label: t(`equip.${e}`) }))} selected={p.equipment} />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="workouts_per_week" className={label}>{t("settings.perWeek")}</label>
            <input id="workouts_per_week" name="workouts_per_week" type="number" min={0} max={7} defaultValue={p.workouts_per_week} className={field} />
          </div>
          <div>
            <label htmlFor="workout_min" className={label}>{t("settings.workoutMin")}</label>
            <input id="workout_min" name="workout_min" type="number" min={10} max={60} step={5} defaultValue={p.workout_min} className={field} />
          </div>
        </div>
        <Submit className={btn.primary}>{t("common.save")}</Submit>
      </form>

      <SectionTitle id="app">{t("settings.app")}</SectionTitle>
      <form action={savePrefsAction} className="space-y-5 rounded-2xl border border-line bg-card p-4">
        <input type="hidden" name="section" value="app" />
        <CheckGroup type="radio" name="locale" legend={t("settings.language")} options={[{ value: "en-US", label: "English (US)" }, { value: "es-ES", label: "Español (España)" }]} selected={[p.locale]} />
        <CheckGroup type="radio" name="units" legend={t("settings.units")} help={t("settings.unitsHelp")} options={[{ value: "metric", label: `${t("recipe.metric")} (g, ml, °C)` }, { value: "us", label: `${t("recipe.us")} (oz, cups, °F)` }]} selected={[p.units]} />
        <fieldset>
          <legend className={label}>{t("settings.reminders")}</legend>
          <p className="text-sm text-muted">{t("settings.remindersHelp")}</p>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <label className="inline-flex min-h-11 items-center gap-2">
              <input type="checkbox" name="reminders" value="1" defaultChecked={p.reminders?.enabled} className="size-5 accent-[var(--brand)]" />
              {t("common.yes")}
            </label>
            <label className="inline-flex items-center gap-2 text-sm">
              {t("settings.reminderTime")}
              <input type="time" name="reminder_time" defaultValue={p.reminders?.time ?? "18:00"} className="min-h-11 rounded-xl border border-line bg-card px-2" />
            </label>
          </div>
        </fieldset>
        <Submit className={btn.primary}>{t("common.save")}</Submit>
      </form>

      <SectionTitle id="inferred">{t("settings.inferred")}</SectionTitle>
      <p className="-mt-2 mb-3 text-sm text-muted">{t("settings.inferredHelp")}</p>
      {inf.length === 0 ? (
        <p className="text-muted">{t("settings.inferred.none")}</p>
      ) : (
        <ul className="space-y-2">
          {inf.map((i) => {
            const ing = ingredientName(i.ingredient, lang);
            return (
              <li key={`${i.kind}:${i.ingredient}`} className="rounded-xl border border-line bg-card p-3">
                <p>{t(i.kind === "dislike" ? "settings.inferred.dislike" : "settings.inferred.like", { ing })}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  <form action={dismissInferenceAction}>
                    <input type="hidden" name="key" value={`${i.kind}:${i.ingredient}`} />
                    <input type="hidden" name="back" value="/settings#inferred" />
                    <Submit className={btn.ghost}>{t("settings.inferred.dismiss")}</Submit>
                  </form>
                  {i.kind === "dislike" && (
                    <form action={confirmDislikeAction}>
                      <input type="hidden" name="ingredientId" value={i.ingredient} />
                      <input type="hidden" name="back" value="/settings#inferred" />
                      <Submit className={btn.ghost}>{t("settings.inferred.exclude", { ing })}</Submit>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <SectionTitle id="hidden">{t("settings.hidden")}</SectionTitle>
      {hidden.length === 0 ? (
        <p className="text-muted">{t("settings.hiddenNone")}</p>
      ) : (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-card">
          {hidden.map((id) => (
            <li key={id} className="flex items-center justify-between gap-2 px-3 py-2">
              <Link href={`/recipe/${id}`} className="hover:underline">{cat.recipes.get(id)?.title[lang] ?? id}</Link>
              <form action={hideAction}>
                <input type="hidden" name="recipeId" value={id} />
                <input type="hidden" name="on" value="0" />
                <input type="hidden" name="back" value="/settings#hidden" />
                <Submit className={btn.ghost}>{t("recipe.unhide")}</Submit>
              </form>
            </li>
          ))}
        </ul>
      )}

      <SectionTitle id="account">{t("settings.account")}</SectionTitle>
      <div className="space-y-4 rounded-2xl border border-line bg-card p-4">
        {currentPeriodEnd && <p className="text-sm">{t("settings.periodEnd", { date: formatDate(currentPeriodEnd, lang, { day: "numeric", month: "long", year: "numeric" }) })}</p>}
        <div>
          {manageUrl ? (
            <a href={manageUrl} target="_blank" rel="noopener noreferrer" className={btn.secondary}>
              {t("settings.subscription")} ↗
            </a>
          ) : (
            <p className="text-sm text-muted">{t("settings.subscriptionMissing")}</p>
          )}
          <p className="mt-1 text-xs text-muted">{t("settings.subscriptionHelp")}</p>
        </div>
        <a href="/api/account/export" className={btn.secondary} download>
          ⬇ {t("settings.export")}
        </a>
        <form action="/auth/logout" method="post">
          <button type="submit" className={btn.ghost}>{t("settings.logout")}</button>
        </form>
        <details className="rounded-xl border border-[#9b2c1f]/30 p-3">
          <summary className="cursor-pointer font-semibold text-[#9b2c1f]">{t("settings.delete")}</summary>
          <p className="mt-2 text-sm">{t("settings.deleteHelp")}</p>
          <form action={deleteAccountAction} className="mt-3 flex flex-wrap items-end gap-2">
            <label className="text-sm">
              {t("settings.deleteConfirm")}
              <input name="confirm" required pattern="DELETE" autoComplete="off" className={field} />
            </label>
            <Submit className={btn.danger}>{t("settings.delete")}</Submit>
          </form>
        </details>
      </div>
    </>
  );
}
