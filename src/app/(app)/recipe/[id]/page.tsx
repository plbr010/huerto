import Link from "next/link";
import { notFound } from "next/navigation";
import { favoriteAction, hideAction, rateAction, swapAction } from "../../actions";
import { brand } from "@/brand";
import { Flash } from "@/components/flash";
import { RecipeArt } from "@/components/recipe-art";
import { Submit } from "@/components/submit";
import { btn, Chip, Notice, PageHeader, SectionTitle } from "@/components/ui";
import { blockReason, safeSubstitutions, weekStartOf } from "@/lib/engine/plan";
import { ingredientLine, ingredientName, renderText, scaleQty, type Units } from "@/lib/format";
import { tKey } from "@/lib/i18n";
import { getCatalog, loadHistory, recipeState, toPrefs, trackEvent } from "@/lib/server/app";
import { getContext } from "@/lib/server/context";
import { requestLang } from "@/lib/request-lang";
import { asSubscriber } from "@/lib/server/db";

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function RecipePage({ params, searchParams }: PageProps<"/recipe/[id]">) {
  const { subscriberId: sid, profile, t, lang, now } = await getContext();
  const { id } = await params;
  const sp = await searchParams;
  const cat = await getCatalog();
  const r = cat.recipes.get(id);
  if (!r) notFound();
  const servings = Math.max(1, Math.min(12, Number(one(sp.s)) || profile.household || r.servings));
  const units: Units = one(sp.u) === "us" ? "us" : one(sp.u) === "metric" ? "metric" : profile.units;
  const itemId = /^[0-9a-f-]{36}$/i.test(one(sp.item)) ? one(sp.item) : null;
  const prefs = toPrefs(profile);
  const [state, history] = await Promise.all([recipeState(sid, r.id), asSubscriber(sid, (q) => loadHistory(q, sid, weekStartOf(now)))]);
  const block = blockReason(r, prefs, history);
  const subs = safeSubstitutions(r, prefs);
  await trackEvent(sid, "recipe_opened", { source: itemId ? "plan" : "explore" });
  const self = (extra: Record<string, string | number>) => {
    const u = new URLSearchParams({ s: String(servings), u: units, ...(itemId ? { item: itemId } : {}), ...Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, String(v)])) });
    return `/recipe/${r.id}?${u}`;
  };
  const back = `/recipe/${r.id}${itemId ? `?item=${itemId}` : ""}`;
  const allergenList = (ids: string[]) => ids.map((a) => tKey(t, `allergen.${a}`)).join(", ");

  return (
    <article>
      <PageHeader title={r.title[lang]} subtitle={r.description[lang]} back={{ href: itemId ? "/today" : "/explore", label: t("common.back") }} />
      <Flash t={t} err={sp.err} />
      <RecipeArt id={r.id} family={r.family} label={t("common.illustration")} className="aspect-[16/9]" />
      <p className="mt-1 text-right text-xs text-muted">{t("common.illustration")}</p>

      {block && block !== "hidden" && (
        <div className="mt-3">
          <Notice tone="warn" role="alert">
            {t("recipe.warning", { reason: tKey(t, `err.blocked_${block}`) })}
          </Notice>
        </div>
      )}
      {state.hidden && (
        <div className="mt-3">
          <Notice tone="warn">{t("recipe.hiddenNote")}</Notice>
        </div>
      )}

      <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="facts">
        <li><Chip tone="brand">{t("recipe.total", { n: r.totalMin })}</Chip></li>
        <li><Chip>{t("recipe.prep", { n: r.prepMin })}</Chip></li>
        {r.cookMin > 0 && <li><Chip>{t("recipe.cook", { n: r.cookMin })}</Chip></li>}
        <li><Chip>{t(`recipe.difficulty.${r.difficulty}`)}</Chip></li>
        <li><Chip>{t(`recipe.diet.${r.diet}`)}</Chip></li>
        <li><Chip>{t(`recipe.cost.${r.cost}`)}</Chip></li>
        <li><Chip>{tKey(t, `cuisine.${r.cuisine}`)}</Chip></li>
      </ul>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={`/recipe/${r.id}/cook?s=${servings}&u=${units}${itemId ? `&item=${itemId}` : ""}`} className={btn.primary}>
          👩‍🍳 {t("recipe.cookMode")}
        </Link>
        {itemId && !block && (
          <form action={swapAction}>
            <input type="hidden" name="itemId" value={itemId} />
            <input type="hidden" name="recipeId" value={r.id} />
            <input type="hidden" name="back" value="/today" />
            <Submit className={btn.secondary}>{t("recipe.useInPlan")}</Submit>
          </form>
        )}
        <form action={favoriteAction}>
          <input type="hidden" name="recipeId" value={r.id} />
          <input type="hidden" name="on" value={state.favorite ? "0" : "1"} />
          <input type="hidden" name="back" value={back} />
          <Submit className={btn.secondary} aria-pressed={state.favorite}>
            {state.favorite ? `★ ${t("recipe.unfavorite")}` : `☆ ${t("recipe.favorite")}`}
          </Submit>
        </form>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-[2fr_3fr]">
        <section aria-labelledby="ing">
          <h2 id="ing" className="mb-2 text-xl font-semibold">{t("recipe.ingredients")}</h2>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold">{t("recipe.servings")}</span>
            <Link href={self({ s: Math.max(1, servings - 1) })} className={btn.ghost} aria-label="−1">−</Link>
            <span className="tabular min-w-6 text-center" aria-live="polite">{servings}</span>
            <Link href={self({ s: Math.min(12, servings + 1) })} className={btn.ghost} aria-label="+1">+</Link>
            <span className="ml-2 font-semibold">{t("recipe.units")}</span>
            <Link href={self({ u: "metric" })} aria-current={units === "metric" ? "true" : undefined} className={units === "metric" ? "rounded-full bg-brand px-3 py-1 text-white" : "rounded-full px-3 py-1 text-brand"}>{t("recipe.metric")}</Link>
            <Link href={self({ u: "us" })} aria-current={units === "us" ? "true" : undefined} className={units === "us" ? "rounded-full bg-brand px-3 py-1 text-white" : "rounded-full px-3 py-1 text-brand"}>{t("recipe.us")}</Link>
          </div>
          <ul className="space-y-2">
            {r.ingredients.map((i) => (
              <li key={i.id} className="border-b border-line pb-2">
                <span className="font-medium">{ingredientLine(i.id, scaleQty(i.qty, i.scalable, r.servings, servings), i.unit, units, lang)}</span>
                {i.optional && <span className="text-muted"> {t("recipe.optionalMark")}</span>}
                {i.note && <span className="block text-sm text-muted">{renderText(i.note[lang], units)}</span>}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-muted">
            {r.allergens.length ? t("recipe.contains", { list: allergenList(r.allergens) }) : t("recipe.noAllergens")}
            {r.optionalAllergens.length > 0 && <> {t("recipe.optionalContains", { list: allergenList(r.optionalAllergens) })}</>}
          </p>
          {subs.length > 0 && (
            <>
              <h3 className="mt-4 mb-1 font-serif text-lg text-brand">{t("recipe.substitutions")}</h3>
              <ul className="space-y-1 text-sm">
                {subs.map((s) => (
                  <li key={s.ingredient + s.replacement}>
                    {t("recipe.substitutionLine", { from: ingredientName(s.ingredient, lang), to: ingredientName(s.replacement, lang) })}
                    {s.note && <span className="text-muted"> · {s.note[lang]}</span>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
        <section aria-labelledby="steps">
          <h2 id="steps" className="mb-2 text-xl font-semibold">{t("recipe.steps")}</h2>
          <ol className="space-y-4">
            {r.steps.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft font-semibold text-brand tabular" aria-hidden>{i + 1}</span>
                <p className="pt-1">{renderText(s[lang], units)}</p>
              </li>
            ))}
          </ol>
          {r.storage && (
            <>
              <SectionTitle>{t("recipe.storage")}</SectionTitle>
              <p className="text-sm">{renderText(r.storage[lang], units)}</p>
            </>
          )}
        </section>
      </div>

      <section aria-labelledby="rate" className="mt-8 rounded-2xl border border-line bg-card p-4">
        <h2 id="rate" className="text-lg font-semibold">{t("recipe.rate")}</h2>
        <div className="mt-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <form key={n} action={rateAction}>
              <input type="hidden" name="recipeId" value={r.id} />
              <input type="hidden" name="stars" value={n} />
              <input type="hidden" name="back" value={back} />
              <Submit className="grid size-11 place-items-center rounded-full text-2xl text-accent hover:bg-accent-soft" aria-label={t("recipe.rateN", { n })} aria-pressed={state.stars === n}>
                {state.stars !== null && n <= state.stars ? "★" : "☆"}
              </Submit>
            </form>
          ))}
        </div>
        <form action={hideAction} className="mt-3">
          <input type="hidden" name="recipeId" value={r.id} />
          <input type="hidden" name="on" value={state.hidden ? "0" : "1"} />
          <input type="hidden" name="back" value={back} />
          <Submit className={btn.ghost}>{state.hidden ? t("recipe.unhide") : `🚫 ${t("recipe.hide")}`}</Submit>
        </form>
      </section>
      <p className="mt-6 text-xs text-muted">{t("recipe.original", { brand: brand.name })}</p>
    </article>
  );
}

export async function generateMetadata({ params }: PageProps<"/recipe/[id]">) {
  const { id } = await params;
  const r = (await getCatalog()).recipes.get(id);
  return { title: r ? r.title[await requestLang()] : "Recipe" };
}
