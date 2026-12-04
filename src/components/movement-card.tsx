import Link from "next/link";
import { moveStatusAction } from "@/app/(app)/actions";
import type { T } from "@/lib/i18n";
import type { MovementRow } from "@/lib/server/app";
import { Submit } from "./submit";
import { btn, Chip } from "./ui";

export function MovementCard({ move, t, showDay = false }: { move: MovementRow; t: T; showDay?: boolean }) {
  const s = move.session;
  const done = move.status === "done";
  return (
    <article className="rounded-2xl border border-line bg-card p-4">
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wide text-muted uppercase">
        {showDay && <span>{t(`day.${move.day}` as "day.0")}</span>}
        <span>{t(`focus.${s.focus}`)}</span>
        {done && <Chip tone="brand">✓ {t("move.done")}</Chip>}
      </div>
      <h3 className="mt-1 font-serif text-lg text-ink">
        <Link href={`/move/session/${move.id}`} className="hover:underline">
          {t(`focus.${s.focus}`)} · {t("move.est", { n: s.estMin })}
        </Link>
      </h3>
      <p className="text-sm text-muted">
        {t("move.count", { n: s.warmup.length + s.main.length + s.cooldown.length })} · {t("move.warmup")} → {t("move.main")} → {t("move.cooldown")}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Link href={`/move/session/${move.id}`} className={done ? btn.secondary : btn.primary}>
          {done ? t("common.open") : t("today.startSession")}
        </Link>
        <form action={moveStatusAction}>
          <input type="hidden" name="id" value={move.id} />
          <input type="hidden" name="status" value={done ? "planned" : "done"} />
          <Submit className={btn.ghost}>{done ? `↺ ${t("common.markUndone")}` : `✓ ${t("move.markDone")}`}</Submit>
        </form>
      </div>
    </article>
  );
}
