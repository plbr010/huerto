import Link from "next/link";
import { ExerciseArt } from "@/components/exercise-art";
import { notFound } from "next/navigation";
import { moveStatusAction } from "../../../actions";
import { GuidedTimer, type TimedStep } from "@/components/guided-timer";
import { Submit } from "@/components/submit";
import { btn, Chip, Notice, PageHeader } from "@/components/ui";
import type { SessionBlock } from "@/lib/engine/movement";
import { getCatalog, getMovementItem } from "@/lib/server/app";
import { getContext } from "@/lib/server/context";

export const metadata = { title: "Workout" };

export default async function SessionPage({ params }: PageProps<"/move/session/[id]">) {
  const { subscriberId: sid, t, lang } = await getContext();
  const { id } = await params;
  const [m, cat] = await Promise.all([getMovementItem(sid, id), getCatalog()]);
  if (!m) notFound();
  const s = m.session;
  const dose = (b: SessionBlock) =>
    [t("move.sets", { n: b.sets }), b.reps ? t("move.reps", { n: b.reps }) : b.seconds ? t("move.seconds", { n: b.seconds }) : "", b.perSide ? t("move.perSide") : "", b.restSec ? t("move.rest", { n: b.restSec }) : ""].filter(Boolean).join(" · ");
  const steps: TimedStep[] = [];
  for (const b of [...s.warmup, ...s.main, ...s.cooldown]) {
    const e = cat.exercises.get(b.exerciseId);
    if (!e) continue;
    for (let k = 1; k <= b.sets; k++) {
      const sides = b.perSide ? 2 : 1;
      for (let side = 1; side <= sides; side++)
        steps.push({ title: e.title[lang], detail: `${k}/${b.sets}${b.reps ? ` · ${t("move.reps", { n: b.reps })}` : ""}${b.perSide ? ` · ${t("move.side", { n: side })}` : ""}`, seconds: b.seconds ?? null });
      if (b.restSec && k < b.sets) steps.push({ title: e.title[lang], seconds: b.restSec, rest: true });
    }
  }
  const sections: [string, SessionBlock[]][] = [
    [t("move.warmup"), s.warmup],
    [t("move.main"), s.main],
    [t("move.cooldown"), s.cooldown],
  ];
  return (
    <>
      <PageHeader title={`${t(`focus.${s.focus}`)} · ${t("move.est", { n: s.estMin })}`} subtitle={t(`day.${m.day}` as "day.0")} back={{ href: "/move", label: t("move.title") }} />
      <Notice tone="warn">{t("move.safety")}</Notice>
      <div className="mt-4">
        <GuidedTimer steps={steps} focus={s.focus} labels={{ start: t("move.playerStart"), pause: t("move.playerPause"), next: t("move.playerNext"), done: t("move.playerDone"), title: t("move.player"), restLabel: t("move.rest", { n: "" }).trim() }} />
      </div>
      {sections.map(([title, blocks]) => (
        <section key={title} className="mt-6">
          <h2 className="mb-2 text-xl font-semibold">{title}</h2>
          <ol className="space-y-2">
            {blocks.map((b) => {
              const e = cat.exercises.get(b.exerciseId);
              if (!e) return null;
              const easier = e.easier ? cat.exercises.get(e.easier) : null;
              return (
                <li key={b.exerciseId} className="flex gap-3 rounded-2xl border border-line bg-card p-3">
                  <ExerciseArt exercise={e} alt={`${t("common.illustration")}: ${e.title[lang]}`} label={t("common.illustration")} showLabel={false} className="aspect-[8/5] w-28 shrink-0 self-start" />
                  <div className="min-w-0">
                  <Link href={`/move/exercise/${e.id}`} className="font-serif text-lg text-ink hover:underline">
                    {e.title[lang]}
                  </Link>
                  <p className="text-sm text-muted">{dose(b)}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Chip>{t(`impact.${e.impact}`)}</Chip>
                    {easier && (
                      <Link href={`/move/exercise/${easier.id}`} className="text-sm text-brand underline underline-offset-4">
                        {t("move.easier")}: {easier.title[lang]}
                      </Link>
                    )}
                  </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
      <form action={moveStatusAction} className="mt-6">
        <input type="hidden" name="id" value={m.id} />
        <input type="hidden" name="status" value={m.status === "done" ? "planned" : "done"} />
        <input type="hidden" name="back" value={`/move/session/${m.id}`} />
        <Submit className={m.status === "done" ? btn.secondary : btn.primary}>{m.status === "done" ? `↺ ${t("common.markUndone")}` : `✓ ${t("move.markDone")}`}</Submit>
      </form>
    </>
  );
}
