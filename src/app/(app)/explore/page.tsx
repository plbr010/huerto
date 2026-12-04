import Link from "next/link";
import { MEAL_SLOTS, type MealSlot } from "../../../../content/schema";
import { RecipeArt } from "@/components/recipe-art";
import { btn, field, label, PageHeader } from "@/components/ui";
import { tKey } from "@/lib/i18n";
import { exploreRecipes } from "@/lib/server/app";
import { getContext } from "@/lib/server/context";

export const metadata = { title: "Explore" };

const CUISINES = ["mediterranean", "spanish", "italian", "french", "north_african", "levantine", "middle_eastern", "ethiopian", "west_african", "south_asian", "southeast_asian", "east_asian", "japanese", "korean", "mexican", "american", "nordic"];
const TAGS = ["quick", "under_30", "budget", "batch", "make_ahead", "one_pot", "freezer_friendly", "no_cook", "spicy"];
const PAGE = 24;

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function ExplorePage({ searchParams }: PageProps<"/explore">) {
  const { subscriberId: sid, t, lang } = await getContext();
  const sp = await searchParams;
  const q = one(sp.q).slice(0, 80);
  const slot = (MEAL_SLOTS as readonly string[]).includes(one(sp.slot)) ? (one(sp.slot) as MealSlot) : undefined;
  const maxMin = [15, 20, 30, 45, 60].includes(Number(one(sp.max))) ? Number(one(sp.max)) : undefined;
  const cuisine = CUISINES.includes(one(sp.cuisine)) ? one(sp.cuisine) : undefined;
  const tag = TAGS.includes(one(sp.tag)) ? one(sp.tag) : undefined;
  const favoritesOnly = one(sp.fav) === "1";
  const page = Math.max(1, Math.min(200, Number(one(sp.page)) || 1));
  const { total, results, favorites } = await exploreRecipes(sid, { q, slot, maxMin, cuisine, tag, favoritesOnly }, lang, (page - 1) * PAGE, PAGE);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const qs = (p: number) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (slot) u.set("slot", slot);
    if (maxMin) u.set("max", String(maxMin));
    if (cuisine) u.set("cuisine", cuisine);
    if (tag) u.set("tag", tag);
    if (favoritesOnly) u.set("fav", "1");
    u.set("page", String(p));
    return `/explore?${u}`;
  };
  return (
    <>
      <PageHeader title={t("explore.title")} subtitle={t("explore.filtersNote")} />
      <form role="search" className="space-y-3 rounded-2xl border border-line bg-card p-4" action="/explore">
        <div>
          <label htmlFor="q" className={label}>
            {t("explore.search")}
          </label>
          <input id="q" name="q" type="search" defaultValue={q} placeholder={t("explore.searchPlaceholder")} className={field} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label htmlFor="slot" className={label}>
              {t("explore.meal")}
            </label>
            <select id="slot" name="slot" defaultValue={slot ?? ""} className={field}>
              <option value="">{t("explore.any")}</option>
              {MEAL_SLOTS.map((s) => (
                <option key={s} value={s}>
                  {t(`slot.${s}`)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="max" className={label}>
              {t("explore.maxTime")}
            </label>
            <select id="max" name="max" defaultValue={maxMin ? String(maxMin) : ""} className={field}>
              <option value="">{t("explore.any")}</option>
              {[15, 20, 30, 45, 60].map((m) => (
                <option key={m} value={m}>
                  {t("common.min", { n: m })}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cuisine" className={label}>
              {t("explore.cuisine")}
            </label>
            <select id="cuisine" name="cuisine" defaultValue={cuisine ?? ""} className={field}>
              <option value="">{t("explore.any")}</option>
              {CUISINES.map((c) => (
                <option key={c} value={c}>
                  {tKey(t, `cuisine.${c}`)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="tag" className={label}>
              {t("explore.tag")}
            </label>
            <select id="tag" name="tag" defaultValue={tag ?? ""} className={field}>
              <option value="">{t("explore.any")}</option>
              {TAGS.map((x) => (
                <option key={x} value={x}>
                  {tKey(t, `tag.${x}`)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="fav" value="1" defaultChecked={favoritesOnly} className="size-5 accent-[var(--brand)]" />
          {t("explore.favorites")}
        </label>
        <button type="submit" className={btn.primary}>
          {t("explore.apply")}
        </button>
      </form>

      <p className="mt-5 mb-3 text-sm text-muted" role="status">
        {total === 0 ? t("explore.countNone") : total === 1 ? t("explore.countOne") : t("explore.count", { n: total })}
      </p>
      {total === 0 && <p className="text-muted">{t("explore.none")}</p>}
      <ul className="grid gap-3 sm:grid-cols-2">
        {results.map((r) => (
          <li key={r.id}>
            <Link href={`/recipe/${r.id}`} className="block rounded-2xl border border-line bg-card p-2 hover:border-brand/40">
              <RecipeArt id={r.id} family={r.family} image={r.image} lang={lang} label={t("common.illustration")} className="aspect-[16/9]" />
              <div className="px-1 pt-2 pb-1">
                <h2 className="font-serif text-lg leading-snug text-ink">
                  {favorites.has(r.id) && <span aria-label="★">★ </span>}
                  {r.title[lang]}
                </h2>
                <p className="text-sm text-muted">
                  {t("common.min", { n: r.totalMin })} · {tKey(t, `cuisine.${r.cuisine}`)} · {r.mealTypes.map((m) => t(`slot.${m}`)).join(", ")}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <nav aria-label="pagination" className="mt-6 flex items-center justify-between gap-2">
          {page > 1 ? (
            <Link href={qs(page - 1)} className={btn.secondary} rel="prev">
              ← {t("explore.prev")}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-muted tabular">{t("explore.page", { n: page, total: pages })}</span>
          {page < pages ? (
            <Link href={qs(page + 1)} className={btn.secondary} rel="next">
              {t("explore.next")} →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
