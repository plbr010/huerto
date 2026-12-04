"use client";
import { useEffect, useState } from "react";
import { trackAction } from "@/app/(app)/actions";

export interface TimedStep {
  title: string;
  detail?: string;
  /** null = untimed (reps): the person taps Next when done. */
  seconds: number | null;
  rest?: boolean;
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Step-by-step timer for workouts and gentle sessions. Works with keyboard and screen readers. */
export function GuidedTimer({ steps, labels, focus }: { steps: TimedStep[]; labels: { start: string; pause: string; next: string; done: string; title: string; restLabel: string }; focus?: string }) {
  const [i, setI] = useState(-1);
  const [left, setLeft] = useState(0);
  const [running, setRunning] = useState(false);
  const cur = i >= 0 && i < steps.length ? steps[i] : null;

  useEffect(() => {
    if (!running || !cur || cur.seconds === null) return;
    const id = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(id);
  }, [running, cur]);

  const advance = (n: number) => {
    setI(n);
    if (n < steps.length) {
      setLeft(steps[n].seconds ?? 0);
      setRunning(true);
    } else setRunning(false);
  };

  useEffect(() => {
    if (running && cur && cur.seconds !== null && left === 0) {
      navigator.vibrate?.(200);
      advance(i + 1); // eslint-disable-line react-hooks/set-state-in-effect -- timer tick drives the next step
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  return (
    <section aria-labelledby="timer-title" className="rounded-2xl border border-line bg-card p-4">
      <h2 id="timer-title" className="text-lg font-semibold">
        {labels.title}
      </h2>
      {i === -1 && (
        <button
          type="button"
          className="mt-3 min-h-12 w-full rounded-full bg-brand font-semibold text-white"
          onClick={() => {
            void trackAction("workout_started", focus ? { focus } : undefined);
            advance(0);
          }}
        >
          ▶ {labels.start}
        </button>
      )}
      {cur && (
        <div className="mt-3" aria-live="polite">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase tabular">
            {i + 1} / {steps.length} {cur.rest ? `· ${labels.restLabel}` : ""}
          </p>
          <p className={`mt-1 font-serif text-2xl ${cur.rest ? "text-muted" : "text-ink"}`}>{cur.title}</p>
          {cur.detail && <p className="mt-1 text-muted">{cur.detail}</p>}
          {cur.seconds !== null && (
            <p className="mt-3 font-mono text-5xl text-brand tabular" role="timer" aria-live="off">
              {mmss(left)}
            </p>
          )}
          <div className="mt-4 flex gap-2">
            {cur.seconds !== null && (
              <button type="button" className="min-h-12 flex-1 rounded-full border border-brand/30 font-semibold text-brand" onClick={() => setRunning((r) => !r)}>
                {running ? labels.pause : labels.start}
              </button>
            )}
            <button type="button" className="min-h-12 flex-1 rounded-full bg-brand font-semibold text-white" onClick={() => advance(i + 1)}>
              {labels.next} →
            </button>
          </div>
        </div>
      )}
      {i >= steps.length && (
        <p className="mt-3 font-serif text-2xl text-brand" role="status">
          ✓ {labels.done}
        </p>
      )}
    </section>
  );
}
