import Link from "next/link";
import { notFound } from "next/navigation";
import { swapAction } from "../../actions";
import { Flash } from "@/components/flash";
import { RecipeArt } from "@/components/recipe-art";
import { Submit } from "@/components/submit";
import { btn, Chip, PageHeader } from "@/components/ui";
import { getCatalog, swapOptions, UserError } from "@/lib/server/app";
import { getContext } from "@/lib/server/context";

export const metadata = { title: "Swap" };

export default async function SwapPage({ params, searchParams }: PageProps<"/swap/[itemId]">) {
  const { subscriberId: sid, t, lang } = await getContext();
  const { itemId } = await params;
  const sp = await searchParams;
  const back = typeof sp.back === "string" && sp.back.startsWith("/") && !sp.back.startsWith("//") ? sp.back : "/today";
  const cat = await getCatalog();
  let data;
  try {
    data = await swapOptions(sid, itemId, 6);
  } catch (e) {
    if (e instanceof UserError) notFound();
    throw e;
  }
  const current = cat.recipes.get(data.item.recipe_id);
  return (
    <>
      <PageHeader title={t("swap.title", { slot: t(`slot.${data.item.slot}`).toLowerCase() })} back={{ href: back, label: t("common.back") }} />
      <Flash t={t} err={sp.err} />
      {current && (
        <p className="mb-5 text-sm text-muted">
          {t("swap.current")}: <strong className="text-ink">{current.title[lang]}</strong>
        </p>
      )}
      <h2 className="mb-3 text-xl font-semibold">{t("swap.options")}</h2>
      {data.options.length === 0 && <p className="text-muted">{t("swap.none")}</p>}
      <ul className="space-y-3">
        {data.options.map(({ recipe: r, reasons }) => (
          <li key={r.id} className="rounded-2xl border border-line bg-card p-3">
            <div className="flex gap-3">
              <RecipeArt id={r.id} family={r.family} image={r.image} lang={lang} label={t("common.illustration")} className="aspect-[4/3] w-24 shrink-0" />
              <div className="min-w-0 flex-1">
                <h3 className="font-serif text-lg leading-snug text-ink">
                  <Link href={`/recipe/${r.id}`} className="hover:underline">
                    {r.title[lang]}
                  </Link>
                </h3>
                <p className="text-sm text-muted">{t("common.min", { n: r.totalMin })}</p>
                <ul className="mt-1 flex flex-wrap gap-1" aria-label={t("why.title")}>
                  {reasons.slice(0, 3).map((x) => (
                    <li key={x}>
                      <Chip tone="brand">{t(`reason.${x}`)}</Chip>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <form action={swapAction} className="mt-2">
              <input type="hidden" name="itemId" value={itemId} />
              <input type="hidden" name="recipeId" value={r.id} />
              <input type="hidden" name="back" value={back} />
              <Submit className={btn.primary}>{t("swap.choose")}</Submit>
            </form>
          </li>
        ))}
      </ul>
      <Link href={`/explore?slot=${data.item.slot}`} className={`${btn.ghost} mt-4`}>
        {t("swap.searchMore")} →
      </Link>
    </>
  );
}
