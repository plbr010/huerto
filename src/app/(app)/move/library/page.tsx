import Link from "next/link";
import { Chip, PageHeader } from "@/components/ui";
import { exerciseAllowed } from "@/lib/engine/movement";
import { getCatalog, toMovePrefs } from "@/lib/server/app";
import { getContext } from "@/lib/server/context";

export const metadata = { title: "Exercise library" };

export default async function LibraryPage() {
  const { profile, t, lang } = await getContext();
  const cat = await getCatalog();
  const prefs = toMovePrefs(profile);
  const list = [...cat.exercises.values()].filter((e) => exerciseAllowed(e, prefs)).sort((a, b) => a.category.localeCompare(b.category) || a.title[lang].localeCompare(b.title[lang]));
  const groups = [...new Set(list.map((e) => e.category))];
  return (
    <>
      <PageHeader title={t("move.library")} subtitle={t("move.libraryHelp", { n: list.length })} back={{ href: "/move", label: t("move.title") }} />
      {groups.map((g) => (
        <section key={g} className="mb-6">
          <h2 className="mb-2 text-xl font-semibold">{t(`cat.${g}`)}</h2>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-card">
            {list
              .filter((e) => e.category === g)
              .map((e) => (
                <li key={e.id}>
                  <Link href={`/move/exercise/${e.id}`} className="flex min-h-12 items-center justify-between gap-2 px-4 py-2 hover:bg-brand-soft">
                    <span>{e.title[lang]}</span>
                    <Chip>{t(`level.${e.level}`)}</Chip>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </>
  );
}
