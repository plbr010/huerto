import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { brand } from "@/brand";
import { Submit } from "@/components/submit";
import { btn, Notice } from "@/components/ui";
import { asService } from "@/lib/server/db";
import { env } from "@/lib/server/env";
import { accessStatus } from "@/lib/server/integration";
import { DEMO_CLOCK_COOKIE, getNow, getViewer } from "@/lib/server/session";
import { demoClearLogAction, demoClockAction, demoEnterAction, demoEventAction, demoQuickStartAction, demoResetAction } from "./actions";
import { PERSONAS } from "./personas";

export const metadata = { title: "Demo" };

/**
 * Local demo console. Plays the role of the funnel partner with fictional personas.
 * Not available in production builds (and never without DEMO_MODE=true).
 */
export default async function DemoPage() {
  if (!env.demoEnabled) notFound();
  const jar = await cookies();
  const now = await getNow();
  const offset = Number(jar.get(DEMO_CLOCK_COOKIE)?.value ?? 0) || 0;
  const log = (jar.get("greendiet_demo_log")?.value ?? "").split("|").filter(Boolean);
  const viewer = await getViewer();
  const states = await asService(async (q) => {
    const out: Record<string, { status: string; end: Date | null; sid: string } | null> = {};
    for (const p of PERSONAS) {
      const [s] = await q.query<{ id: string }>("select id from subscribers where external_id = $1", [p.id]);
      if (!s) out[p.id] = null;
      else {
        const a = await accessStatus(q, s.id, now);
        out[p.id] = { status: a.status, end: a.currentPeriodEnd, sid: s.id };
      }
    }
    return out;
  });
  const events: [string, string][] = [
    ["quiz", "quiz.completed"],
    ["pending", "access.pending"],
    ["granted", "access.granted (+30 d)"],
    ["renewed", "access.renewed (+60 d)"],
    ["expired", "access.expired"],
    ["late_pending", "Late access.pending (1 h old)"],
    ["duplicate", "Resend last event"],
  ];
  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <p className="font-serif text-2xl font-semibold text-brand">{brand.name} · Demo</p>
      <h1 className="mt-2 text-3xl font-semibold">Funnel simulator</h1>
      <div className="mt-3">
        <Notice tone="warn">
          Local demo only. Personas are fictional. Each button sends an HMAC-signed event to <code>/api/integration/events</code>, the same endpoint the partner calls; access is then decided by the
          server. Nothing is sent outside this machine. This page returns 404 in production.
        </Notice>
      </div>

      <section className="mt-6 rounded-2xl border border-line bg-card p-4" aria-labelledby="clock">
        <h2 id="clock" className="text-xl font-semibold">Demo clock</h2>
        <p className="mt-1 text-sm">
          App date: <strong>{now.toISOString().slice(0, 10)}</strong> {offset ? `(+${offset} days)` : "(real time)"}. Moving forward lets you see next week&apos;s plan, the weekly review and expiry.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <form action={demoClockAction}>
            <input type="hidden" name="op" value="plus7" />
            <Submit className={btn.secondary}>+7 days</Submit>
          </form>
          <form action={demoClockAction}>
            <input type="hidden" name="op" value="reset" />
            <Submit className={btn.ghost}>Back to today</Submit>
          </form>
        </div>
      </section>

      <div className="mt-6 space-y-4">
        {PERSONAS.map((p) => {
          const st = states[p.id];
          const signedIn = viewer && st && viewer.subscriberId === st.sid;
          return (
            <section key={p.id} aria-labelledby={p.id} className="rounded-2xl border border-line bg-card p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id={p.id} className="text-xl font-semibold">
                  {p.name}
                </h2>
                <span className="text-sm">
                  Server status: <strong>{st ? st.status : "no account"}</strong>
                  {st?.end ? ` · until ${st.end.toISOString().slice(0, 10)}` : ""}
                  {signedIn ? " · signed in here" : ""}
                </span>
              </div>
              <p className="text-sm text-muted">{p.blurb}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <form action={demoQuickStartAction}>
                  <input type="hidden" name="persona" value={p.id} />
                  <Submit className={btn.primary}>Quiz + payment approved → open app</Submit>
                </form>
                <form action={demoEnterAction}>
                  <input type="hidden" name="persona" value={p.id} />
                  <Submit className={btn.secondary}>Open app with one-time link</Submit>
                </form>
              </div>
              <details className="mt-3">
                <summary className="cursor-pointer text-sm font-semibold text-brand">Send individual events</summary>
                <div className="mt-2 flex flex-wrap gap-2">
                  {events.map(([kind, labelText]) => (
                    <form key={kind} action={demoEventAction}>
                      <input type="hidden" name="persona" value={p.id} />
                      <input type="hidden" name="kind" value={kind} />
                      <Submit className={btn.ghost}>{labelText}</Submit>
                    </form>
                  ))}
                  <form action={demoResetAction}>
                    <input type="hidden" name="persona" value={p.id} />
                    <Submit className={btn.ghost}>Reset persona (delete data)</Submit>
                  </form>
                </div>
              </details>
            </section>
          );
        })}
      </div>

      <section className="mt-6 rounded-2xl border border-line bg-card p-4" aria-labelledby="log">
        <div className="flex items-center justify-between">
          <h2 id="log" className="text-xl font-semibold">Responses</h2>
          <form action={demoClearLogAction}>
            <Submit className={btn.ghost}>Clear</Submit>
          </form>
        </div>
        {log.length === 0 ? (
          <p className="text-sm text-muted">No events sent yet.</p>
        ) : (
          <ol className="mt-2 space-y-1 font-mono text-sm" role="log">
            {log.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ol>
        )}
      </section>
      <p className="mt-6 text-sm">
        <Link href="/today" className="font-semibold text-brand underline underline-offset-4">
          Go to the app →
        </Link>
      </p>
    </main>
  );
}
