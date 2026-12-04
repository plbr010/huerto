import Link from "next/link";
import { notFound } from "next/navigation";
import { ExerciseArt } from "@/components/exercise-art";
import { Chip, Notice, PageHeader, SectionTitle } from "@/components/ui";
import { exerciseAllowed } from "@/lib/engine/movement";
import { getCatalog, toMovePrefs } from "@/lib/server/app";
import { getContext } from "@/lib/server/context";

export const metadata = { title: "Exercise" };

export default async function ExercisePage({ params }: PageProps<"/move/exercise/[id]">) {
  const { profile, t, lang } = await getContext();
  const { id } = await params;
  const cat = await getCatalog();
  const e = cat.exercises.get(id);
  if (!e) notFound();
  const prefs = toMovePrefs(profile);
  const easier = e.easier ? cat.exercises.get(e.easier) : null;
  const harder = e.harder ? cat.exercises.get(e.harder) : null;
  const d = e.dose;
  return (
    <article>
      <PageHeader title={e.title[lang]} subtitle={e.description[lang]} back={{ href: "/move/library", label: t("move.library") }} />
      <ExerciseArt exercise={e} alt={`${t("common.illustration")}: ${e.title[lang]}`} label={t("common.illustration")} className="mb-4 aspect-[8/5]" />
      <ul className="mb-4 flex flex-wrap gap-1.5">
        <li><Chip tone="brand">{t(`level.${e.level}`)}</Chip></li>
        <li><Chip>{t(`impact.${e.impact}`)}</Chip></li>
        {e.equipment.map((q) => (
          <li key={q}><Chip>{t(`equip.${q}`)}</Chip></li>
        ))}
        <li>
          <Chip>
            {t("move.sets", { n: d.sets })} · {d.reps ? t("move.reps", { n: d.reps }) : t("move.seconds", { n: d.seconds ?? 30 })}
            {d.perSide ? ` · ${t("move.perSide")}` : ""}
          </Chip>
        </li>
      </ul>
      {!exerciseAllowed(e, prefs) && <Notice tone="warn">{t("move.safety")}</Notice>}
      <SectionTitle>{t("move.start")}</SectionTitle>
      <p>{e.startPosition[lang]}</p>
      <SectionTitle>{t("move.how")}</SectionTitle>
      <ol className="list-decimal space-y-2 pl-5">
        {e.steps.map((s, i) => (
          <li key={i}>{s[lang]}</li>
        ))}
      </ol>
      <SectionTitle>{t("move.mistakes")}</SectionTitle>
      <ul className="list-disc space-y-1 pl-5">
        {e.mistakes.map((s, i) => (
          <li key={i}>{s[lang]}</li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap gap-3">
        {easier && exerciseAllowed(easier, prefs) && (
          <Link href={`/move/exercise/${easier.id}`} className="text-brand underline underline-offset-4">
            ↓ {t("move.easier")}: {easier.title[lang]}
          </Link>
        )}
        {harder && exerciseAllowed(harder, prefs) && (
          <Link href={`/move/exercise/${harder.id}`} className="text-brand underline underline-offset-4">
            ↑ {t("move.harder")}: {harder.title[lang]}
          </Link>
        )}
      </div>
      <p className="mt-6 text-sm text-muted">{t("move.safety")}</p>
    </article>
  );
}
