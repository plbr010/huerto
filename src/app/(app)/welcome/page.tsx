import { ALLERGENS } from "../../../../content/source/ingredients";
import { MEAL_SLOTS } from "../../../../content/schema";
import { savePrefsAction } from "../actions";
import { brand } from "@/brand";
import { CheckGroup } from "@/components/check-group";
import { Submit } from "@/components/submit";
import { btn, field, label, PageHeader } from "@/components/ui";
import { getContext } from "@/lib/server/context";

export const metadata = { title: "Welcome" };

export default async function WelcomePage() {
  const { profile: p, t } = await getContext();
  return (
    <>
      <PageHeader title={t("welcome.title", { brand: brand.name })} subtitle={t("welcome.intro")} />
      <form action={savePrefsAction} className="space-y-5 rounded-2xl border border-line bg-card p-4">
        <input type="hidden" name="section" value="welcome" />
        <input type="hidden" name="onboarding" value="1" />
        <CheckGroup type="radio" name="locale" legend={t("settings.language")} options={[{ value: "en-US", label: "English (US)" }, { value: "es-ES", label: "Español (España)" }]} selected={[p.locale]} />
        <CheckGroup type="radio" name="units" legend={t("settings.units")} help={t("settings.unitsHelp")} options={[{ value: "metric", label: `${t("recipe.metric")} (g, ml, °C)` }, { value: "us", label: `${t("recipe.us")} (oz, cups, °F)` }]} selected={[p.units]} />
        <CheckGroup type="radio" name="diet" legend={t("settings.diet")} options={(["vegan", "vegetarian", "mostly_plant"] as const).map((d) => ({ value: d, label: t(`diet.${d}`) }))} selected={[p.diet]} />
        <CheckGroup name="allergens" legend={t("settings.allergens")} help={t("settings.allergensHelp")} options={ALLERGENS.map((a) => ({ value: a, label: t(`allergen.${a}`) }))} selected={p.allergens} />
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
        <Submit className={btn.primary}>{t("welcome.cta")} →</Submit>
      </form>
    </>
  );
}
