import { notFound } from "next/navigation";
import { CookMode } from "@/components/cook-mode";
import { ingredientLine, renderText, scaleQty, type Units } from "@/lib/format";
import type { Key } from "@/lib/i18n";
import { getCatalog } from "@/lib/server/app";
import { getContext } from "@/lib/server/context";

export const metadata = { title: "Cook mode" };
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function CookPage({ params, searchParams }: PageProps<"/recipe/[id]/cook">) {
  const { profile, t, lang } = await getContext();
  const { id } = await params;
  const sp = await searchParams;
  const r = (await getCatalog()).recipes.get(id);
  if (!r) notFound();
  const servings = Math.max(1, Math.min(12, Number(one(sp.s)) || profile.household || r.servings));
  const units: Units = one(sp.u) === "us" ? "us" : one(sp.u) === "metric" ? "metric" : profile.units;
  const itemId = /^[0-9a-f-]{36}$/i.test(one(sp.item)) ? one(sp.item) : null;
  const byId = new Map(r.ingredients.map((i) => [i.id, i]));
  const steps = r.steps.map((s) => ({
    text: renderText(s[lang], units),
    timerSec: s.timerSec ?? null,
    uses: s.uses
      .map((u) => byId.get(u))
      .filter((i) => !!i)
      .map((i) => ingredientLine(i.id, scaleQty(i.qty, i.scalable, r.servings, servings), i.unit, units, lang)),
  }));
  const keys: Key[] = ["cook.title", "cook.prev", "cook.next", "cook.finish", "cook.startTimer", "cook.pauseTimer", "cook.resetTimer", "cook.timerDone", "cook.awake", "cook.awakeUnavailable", "cook.forThisStep", "cook.exit", "cook.markDone", "common.done"];
  const labels = Object.fromEntries(keys.map((k) => [k, t(k)])) as Record<Key, string>;
  const stepLabels = r.steps.map((_, i) => t("cook.step", { n: i + 1, total: r.steps.length }));
  return <CookMode title={r.title[lang]} steps={steps} labels={labels} stepLabels={stepLabels} exitHref={`/recipe/${r.id}?s=${servings}&u=${units}${itemId ? `&item=${itemId}` : ""}`} itemId={itemId} />;
}
