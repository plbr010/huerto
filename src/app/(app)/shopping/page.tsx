import { shopCheckAction } from "../actions";
import { Flash } from "@/components/flash";
import { Submit } from "@/components/submit";
import { PageHeader } from "@/components/ui";
import type { ShoppingLine } from "@/lib/engine/shopping";
import { formatQty, ingredientLine, ingredientName, type Lang, type Units } from "@/lib/format";
import { tKey, type T } from "@/lib/i18n";
import { shoppingList, trackEvent } from "@/lib/server/app";
import { getContext } from "@/lib/server/context";

export const metadata = { title: "Shopping list" };

function Line({ l, checked, weekStart, units, lang, t }: { l: ShoppingLine; checked: boolean; weekStart: string; units: Units; lang: Lang; t: T }) {
  const counted = l.amounts.filter((a) => a.qty !== null);
  const single = counted.length === 1 && (counted[0].unit === "unit" || counted[0].unit === "clove") ? counted[0] : null;
  const name = single ? ingredientLine(l.ingredientId, single.qty, single.unit, units, lang) : ingredientName(l.ingredientId, lang);
  const qty = single ? "" : counted.map((a) => (a.unit === "unit" || a.unit === "clove" ? `${formatQty(a.qty, a.unit, units, lang)} ×` : formatQty(a.qty, a.unit, units, lang))).join(" + ");
  return (
    <li>
      <form action={shopCheckAction}>
        <input type="hidden" name="weekStart" value={weekStart} />
        <input type="hidden" name="ingredientId" value={l.ingredientId} />
        <input type="hidden" name="on" value={checked ? "0" : "1"} />
        <input type="hidden" name="back" value="/shopping" />
        <Submit className="flex min-h-12 w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-brand-soft" role="checkbox" aria-checked={checked} aria-label={name}>
          <span aria-hidden className={`grid size-6 shrink-0 place-items-center rounded-md border-2 ${checked ? "border-brand bg-brand text-white" : "border-line bg-card"}`}>
            {checked ? "✓" : ""}
          </span>
          <span className={`flex-1 ${checked ? "text-muted line-through" : ""}`}>
            <span className="font-medium">{name}</span>
            {l.optionalOnly && <span className="text-muted"> ({t("shop.optional")})</span>}
            {l.recipes.length > 1 && <span className="block text-xs text-muted">{t("shop.uses", { n: l.recipes.length })}</span>}
          </span>
          {qty && <span className="text-sm text-muted tabular">{qty}</span>}
        </Submit>
      </form>
    </li>
  );
}

export default async function ShoppingPage({ searchParams }: PageProps<"/shopping">) {
  const { subscriberId: sid, now, profile, t, lang } = await getContext();
  const sp = await searchParams;
  const list = await shoppingList(sid, now);
  await trackEvent(sid, "shopping_list_opened");
  const fresh = list.lines.filter((l) => !l.pantry);
  const pantry = list.lines.filter((l) => l.pantry);
  const aisles = [...new Set(fresh.map((l) => l.aisle))];
  return (
    <>
      <PageHeader title={t("shop.title")} subtitle={t("shop.subtitle", { n: list.meals, people: profile.household })} back={{ href: "/week", label: t("nav.week") }} />
      <Flash t={t} err={sp.err} />
      {list.lines.length === 0 && <p className="text-muted">{t("shop.empty")}</p>}
      {aisles.map((a) => (
        <section key={a} aria-labelledby={`aisle-${a}`} className="mb-5">
          <h2 id={`aisle-${a}`} className="mb-1 text-lg font-semibold">
            {tKey(t, `aisle.${a}`)}
          </h2>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-card px-2">
            {fresh
              .filter((l) => l.aisle === a)
              .map((l) => (
                <Line key={l.ingredientId} l={l} checked={list.checked.has(l.ingredientId)} weekStart={list.weekStart} units={list.units} lang={lang} t={t} />
              ))}
          </ul>
        </section>
      ))}
      {pantry.length > 0 && (
        <details className="mb-5">
          <summary className="cursor-pointer text-lg font-semibold text-brand">
            {t("shop.pantry")} ({pantry.length})
          </summary>
          <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-card px-2">
            {pantry.map((l) => (
              <Line key={l.ingredientId} l={l} checked={list.checked.has(l.ingredientId)} weekStart={list.weekStart} units={list.units} lang={lang} t={t} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
