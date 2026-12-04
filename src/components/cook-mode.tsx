"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cookDoneAction, trackAction } from "@/app/(app)/actions";
import type { Key } from "@/lib/i18n";

interface Step {
  text: string;
  timerSec: number | null;
  uses: string[];
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function CookMode({ title, steps, labels, stepLabels, exitHref, itemId }: { title: string; steps: Step[]; labels: Record<Key, string>; stepLabels: string[]; exitHref: string; itemId: string | null }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [awake, setAwake] = useState<"on" | "off" | "unsupported">("off");
  // Timer: while running we store the deadline; while paused, the seconds left (null = not started).
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [paused, setPaused] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  const running = endsAt !== null;
  const left = endsAt !== null ? Math.max(0, Math.ceil((endsAt - tick) / 1000)) : paused;
  const [finished, setFinished] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const step = steps[i];

  // Analytics ping once (no content, just the event name).
  useEffect(() => {
    void trackAction("cook_mode_started");
  }, []);

  // Keep the screen on while cooking, re-acquiring after the tab becomes visible again.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const acquire = async () => {
      try {
        if (!("wakeLock" in navigator)) return setAwake("unsupported");
        lock = await navigator.wakeLock.request("screen");
        setAwake("on");
        lock.addEventListener("release", () => setAwake("off"));
      } catch {
        setAwake("unsupported");
      }
    };
    void acquire();
    const onVis = () => document.visibilityState === "visible" && void acquire();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      void lock?.release();
    };
  }, []);

  useEffect(() => {
    if (endsAt === null) return;
    const id = setInterval(() => {
      const t = Date.now();
      setTick(t);
      if (t >= endsAt) {
        setEndsAt(null);
        setPaused(0);
        navigator.vibrate?.([300, 150, 300]);
      }
    }, 250);
    return () => clearInterval(id);
  }, [endsAt]);

  const startTimer = (seconds: number) => {
    const t = Date.now();
    setTick(t);
    setEndsAt(t + seconds * 1000);
  };
  const pauseTimer = () => {
    setPaused(left);
    setEndsAt(null);
  };
  const resetTimer = () => {
    setPaused(null);
    setEndsAt(null);
  };

  const go = (n: number) => {
    setI(n);
    resetTimer();
    requestAnimationFrame(() => heading.current?.focus());
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" && i < steps.length - 1) go(i + 1);
      if (e.key === "ArrowLeft" && i > 0) go(i - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="flex min-h-[70dvh] flex-col">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-muted">{labels["cook.title"]}</p>
        <Link href={exitHref} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline underline-offset-4">
          {labels["cook.exit"]}
        </Link>
      </div>
      <p className="font-serif text-lg text-brand">{title}</p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className="h-full bg-brand transition-all" style={{ width: `${((i + 1) / steps.length) * 100}%` }} />
      </div>
      <p className="mt-1 text-xs text-muted" role="status">
        {awake === "on" ? `🔆 ${labels["cook.awake"]}` : awake === "unsupported" ? labels["cook.awakeUnavailable"] : ""}
      </p>

      <section className="mt-4 flex-1" aria-live="polite">
        <h1 ref={heading} tabIndex={-1} className="text-sm font-semibold tracking-wide text-muted uppercase outline-none">
          {stepLabels[i]}
        </h1>
        <p className="mt-3 text-2xl leading-relaxed text-ink sm:text-3xl">{step.text}</p>
        {step.uses.length > 0 && (
          <div className="mt-5 rounded-2xl bg-brand-soft p-4">
            <h2 className="text-sm font-semibold text-brand">{labels["cook.forThisStep"]}</h2>
            <ul className="mt-1 list-disc pl-5 text-ink">
              {step.uses.map((u) => (
                <li key={u}>{u}</li>
              ))}
            </ul>
          </div>
        )}
        {step.timerSec && (
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-card p-4">
            <span className={`font-mono text-4xl tabular ${left === 0 ? "text-accent" : "text-ink"}`} role="timer" aria-live="off">
              {mmss(left ?? step.timerSec)}
            </span>
            {left === 0 ? (
              <strong className="text-accent" role="alert">
                {labels["cook.timerDone"]}
              </strong>
            ) : (
              <button type="button" className="min-h-11 rounded-full bg-brand px-5 font-semibold text-white" onClick={() => (running ? pauseTimer() : startTimer(paused ?? step.timerSec!))}>
                {running ? labels["cook.pauseTimer"] : labels["cook.startTimer"]}
              </button>
            )}
            {left !== null && (
              <button type="button" className="min-h-11 rounded-full px-4 font-semibold text-brand hover:bg-brand-soft" onClick={resetTimer}>
                {labels["cook.resetTimer"]}
              </button>
            )}
          </div>
        )}
      </section>

      <div className="sticky bottom-20 mt-6 grid grid-cols-2 gap-3 bg-paper py-3">
        <button type="button" disabled={i === 0} onClick={() => go(i - 1)} className="min-h-14 rounded-full border border-brand/30 bg-card font-semibold text-brand disabled:opacity-40">
          ← {labels["cook.prev"]}
        </button>
        {i < steps.length - 1 ? (
          <button type="button" onClick={() => go(i + 1)} className="min-h-14 rounded-full bg-brand font-semibold text-white">
            {labels["cook.next"]} →
          </button>
        ) : itemId && !finished ? (
          <button
            type="button"
            onClick={async () => {
              await cookDoneAction(itemId);
              setFinished(true);
              router.push("/today");
            }}
            className="min-h-14 rounded-full bg-brand font-semibold text-white"
          >
            ✓ {labels["cook.markDone"]}
          </button>
        ) : (
          <Link href={exitHref} className="grid min-h-14 place-items-center rounded-full bg-brand font-semibold text-white">
            {labels["cook.finish"]}
          </Link>
        )}
      </div>
    </div>
  );
}
