import { checkinAction } from "../actions";
import { Flash } from "@/components/flash";
import { Submit } from "@/components/submit";
import { btn, Card, field, label, PageHeader, SectionTitle } from "@/components/ui";
import { formatDate } from "@/lib/i18n";
import { progress } from "@/lib/server/app";
import { getContext } from "@/lib/server/context";

export const metadata = { title: "Progress" };

function Scale({ name, legend, low, high, value }: { name: string; legend: string; low: string; high: string; value: number | null }) {
  return (
    <fieldset>
      <legend className={label}>{legend}</legend>
      <div className="mt-1 flex items-center gap-1">
        <span className="w-12 text-xs text-muted">{low}</span>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="grid size-11 cursor-pointer place-items-center rounded-full border border-line bg-card has-[:checked]:border-brand has-[:checked]:bg-brand has-[:checked]:text-white has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-accent">
            <input type="radio" name={name} value={n} defaultChecked={value === n} className="sr-only" />
            {n}
          </label>
        ))}
        <span className="w-12 text-right text-xs text-muted">{high}</span>
      </div>
    </fieldset>
  );
}

export default async function ProgressPage({ searchParams }: PageProps<"/progress">) {
  const { subscriberId: sid, now, units, t, lang } = await getContext();
  const sp = await searchParams;
  const p = await progress(sid, now);
  const today = now.toISOString().slice(0, 10);
  const todays = p.checkins.find((c) => c.day === today);
  const num = new Intl.NumberFormat(lang === "es" ? "es-ES" : "en-US", { maximumFractionDigits: 1, useGrouping: false });
  const toDisplayWeight = (kg: string | null) => (kg === null ? "" : num.format(units === "us" ? Number(kg) * 2.20462 : Number(kg)));
  return (
    <>
      <PageHeader title={t("progress.title")} back={{ href: "/more", label: t("nav.more") }} />
      <Flash t={t} err={sp.err} ok={sp.msg === "saved" ? t("common.saved") : null} />
      <div className="grid grid-cols-3 gap-3">
        {[
          [p.streak, t("progress.streak")],
          [p.activeDays, t("progress.activeDays")],
          [p.favorites, t("progress.favorites")],
        ].map(([n, l]) => (
          <Card key={String(l)} className="text-center">
            <p className="font-serif text-3xl text-brand tabular">{n}</p>
            <p className="text-xs text-muted">{l}</p>
          </Card>
        ))}
      </div>

      <SectionTitle>{t("progress.weeks")}</SectionTitle>
      <ul className="space-y-2">
        {p.weeks.map((w) => (
          <li key={w.week_start} className="rounded-xl border border-line bg-card p-3">
            <p className="text-sm font-semibold">{formatDate(w.week_start, lang)}</p>
            <div className="mt-1 grid grid-cols-2 gap-3 text-xs text-muted">
              <div>
                {t("progress.meals", { done: w.meals_done, total: w.meals_total })}
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-line" aria-hidden>
                  <div className="h-full bg-brand" style={{ width: `${w.meals_total ? (w.meals_done / w.meals_total) * 100 : 0}%` }} />
                </div>
              </div>
              <div>
                {t("progress.moves", { done: w.moves_done, total: w.moves_total })}
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-line" aria-hidden>
                  <div className="h-full bg-accent" style={{ width: `${w.moves_total ? (w.moves_done / w.moves_total) * 100 : 0}%` }} />
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <SectionTitle id="checkin">{t("progress.checkin")}</SectionTitle>
      <p className="-mt-2 mb-3 text-sm text-muted">{t("progress.checkinPrivate")}</p>
      <form action={checkinAction} className="space-y-4 rounded-2xl border border-line bg-card p-4">
        <input type="hidden" name="units" value={units} />
        <input type="hidden" name="back" value="/progress" />
        <Scale name="energy" legend={t("progress.energy")} low={t("progress.scale1")} high={t("progress.scale5")} value={todays?.energy ?? null} />
        <Scale name="mood" legend={t("progress.mood")} low={t("progress.scale1")} high={t("progress.scale5")} value={todays?.mood ?? null} />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="water" className={label}>
              {t("progress.water")}
            </label>
            <input id="water" name="water" type="number" inputMode="numeric" min={0} max={30} defaultValue={todays?.water_glasses ?? ""} className={field} />
          </div>
          <div>
            <label htmlFor="weight" className={label}>
              {t("progress.weight", { unit: units === "us" ? "lb" : "kg" })}
            </label>
            <input id="weight" name="weight" type="text" inputMode="decimal" defaultValue={toDisplayWeight(todays?.weight_kg ?? null)} className={field} autoComplete="off" />
          </div>
        </div>
        <div>
          <label htmlFor="note" className={label}>
            {t("progress.note")}
          </label>
          <textarea id="note" name="note" maxLength={500} rows={2} defaultValue={todays?.note ?? ""} className={field} />
        </div>
        <Submit className={btn.primary}>{t("common.save")}</Submit>
      </form>

      <SectionTitle>{t("progress.recent")}</SectionTitle>
      {p.checkins.length === 0 ? (
        <p className="text-muted">{t("progress.noCheckins")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th scope="col" className="py-1 pr-2 font-medium" />
                <th scope="col" className="py-1 pr-2 font-medium">{t("progress.energy")}</th>
                <th scope="col" className="py-1 pr-2 font-medium">{t("progress.mood")}</th>
                <th scope="col" className="py-1 pr-2 font-medium">💧</th>
                <th scope="col" className="py-1 font-medium">{units === "us" ? "lb" : "kg"}</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {[...p.checkins].reverse().map((c) => (
                <tr key={c.day} className="border-t border-line">
                  <th scope="row" className="py-1.5 pr-2 text-left font-medium">{formatDate(c.day, lang, { day: "numeric", month: "short" })}</th>
                  <td className="pr-2">{c.energy ?? "–"}</td>
                  <td className="pr-2">{c.mood ?? "–"}</td>
                  <td className="pr-2">{c.water_glasses ?? "–"}</td>
                  <td>{toDisplayWeight(c.weight_kg) || "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
