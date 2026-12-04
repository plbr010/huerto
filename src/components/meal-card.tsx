import Link from "next/link";
import type { Recipe } from "../../content/schema";
import { mealStatusAction, pinAction, undoSwapAction } from "@/app/(app)/actions";
import type { T } from "@/lib/i18n";
import type { Lang } from "@/lib/format";
import type { PlanItemRow } from "@/lib/server/app";
import { RecipeArt } from "./recipe-art";
import { Submit } from "./submit";
import { btn, Chip } from "./ui";

export function MealCard({ item, recipe, previous, t, lang, back, compact = false, readOnly = false }: { item: PlanItemRow; recipe: Recipe | undefined; previous?: Recipe; t: T; lang: Lang; back: string; compact?: boolean; readOnly?: boolean }) {
  if (!recipe) return null;
  const done = item.status === "done";
  const skipped = item.status === "skipped";
  return (
    <article className={`rounded-2xl border border-line bg-card ${done || skipped ? "opacity-80" : ""}`} aria-label={`${t(`slot.${item.slot}`)}: ${recipe.title[lang]}`}>
      <div className="flex gap-3 p-3">
        {!compact && (
          <Link href={`/recipe/${recipe.id}?item=${item.id}`} className="w-28 shrink-0 sm:w-36" tabIndex={-1} aria-hidden>
            <RecipeArt id={recipe.id} family={recipe.family} image={recipe.image} lang={lang} label={t("common.illustration")} className="aspect-[4/3]" />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold tracking-wide text-muted uppercase">
            {t(`slot.${item.slot}`)}
            {done && <Chip tone="brand">✓ {t("common.done")}</Chip>}
            {skipped && <Chip>{t("common.skipped")}</Chip>}
            {item.pinned && <Chip tone="accent">📌 {t("meal.pinned")}</Chip>}
          </div>
          <h3 className="mt-0.5 font-serif text-lg leading-snug text-ink">
            <Link href={`/recipe/${recipe.id}?item=${item.id}`} className="hover:underline">
              {recipe.title[lang]}
            </Link>
          </h3>
          <p className="text-sm text-muted">
            {t("common.min", { n: recipe.totalMin })} · {t(`recipe.diet.${recipe.diet}`)}
          </p>
          {previous && <p className="mt-1 text-xs text-muted">{t("meal.swappedFrom", { title: previous.title[lang] })}</p>}
          {item.reasons.length > 0 && (
            <details className="mt-1 text-sm">
              <summary className="cursor-pointer text-brand underline-offset-4 hover:underline">{t("why.title")}</summary>
              <ul className="mt-1 flex flex-wrap gap-1">
                {item.reasons.map((r) => (
                  <li key={r}>
                    <Chip tone="brand">{t(`reason.${r}`)}</Chip>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </div>
      {!readOnly && (
        <div className="flex flex-wrap gap-1 border-t border-line px-2 py-1.5">
          {item.status === "planned" ? (
            <>
              <form action={mealStatusAction}>
                <input type="hidden" name="itemId" value={item.id} />
                <input type="hidden" name="status" value="done" />
                <input type="hidden" name="back" value={back} />
                <Submit className={btn.ghost}>✓ {t("common.markDone")}</Submit>
              </form>
              <Link href={`/swap/${item.id}?back=${encodeURIComponent(back)}`} className={btn.ghost}>
                ⇄ {t("meal.swap")}
              </Link>
              <form action={mealStatusAction}>
                <input type="hidden" name="itemId" value={item.id} />
                <input type="hidden" name="status" value="skipped" />
                <input type="hidden" name="back" value={back} />
                <Submit className={btn.ghost}>{t("common.skip")}</Submit>
              </form>
            </>
          ) : (
            <form action={mealStatusAction}>
              <input type="hidden" name="itemId" value={item.id} />
              <input type="hidden" name="status" value="planned" />
              <input type="hidden" name="back" value={back} />
              <Submit className={btn.ghost}>↺ {t("common.undo")}</Submit>
            </form>
          )}
          {item.previous_recipe_id && item.status === "planned" && (
            <form action={undoSwapAction}>
              <input type="hidden" name="itemId" value={item.id} />
              <input type="hidden" name="back" value={back} />
              <Submit className={btn.ghost}>↶ {t("meal.undoSwap")}</Submit>
            </form>
          )}
          <form action={pinAction} className="ml-auto">
            <input type="hidden" name="itemId" value={item.id} />
            <input type="hidden" name="back" value={back} />
            <Submit className={btn.ghost} aria-pressed={item.pinned}>
              {item.pinned ? t("meal.unpin") : t("meal.pin")}
            </Submit>
          </form>
        </div>
      )}
    </article>
  );
}
