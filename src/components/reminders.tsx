"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

interface Nudge {
  key: string;
  text: string;
  href?: string;
  cta?: string;
  /** "HH:MM" local time after which the nudge shows; omitted = always. */
  after?: string;
}

/**
 * In-app reminders only (no email, push or SMS). Uses the device's local clock so the time
 * matches the subscriber's day; dismissals are remembered on this device for the day.
 */
export function Reminders({ nudges, dismissLabel }: { nudges: Nudge[]; dismissLabel: string }) {
  const [visible, setVisible] = useState<Nudge[]>([]);
  useEffect(() => {
    const now = new Date();
    const day = now.toLocaleDateString("sv-SE");
    const hhmm = now.toTimeString().slice(0, 5);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- depends on the device clock and storage, unavailable during SSR
    setVisible(nudges.filter((n) => (!n.after || hhmm >= n.after) && localStorage.getItem(`greendiet:nudge:${n.key}`) !== day));
  }, [nudges]);
  if (!visible.length) return null;
  return (
    <div className="mb-4 space-y-2" role="status">
      {visible.map((n) => (
        <div key={n.key} className="flex items-center gap-3 rounded-xl bg-accent-soft px-4 py-2 text-sm text-[#5e2a12]">
          <span className="flex-1">{n.text}</span>
          {n.href && n.cta && (
            <Link href={n.href} className="font-semibold underline underline-offset-4">
              {n.cta}
            </Link>
          )}
          <button
            type="button"
            aria-label={dismissLabel}
            className="grid min-h-11 min-w-11 place-items-center rounded-full hover:bg-white/50"
            onClick={() => {
              localStorage.setItem(`greendiet:nudge:${n.key}`, new Date().toLocaleDateString("sv-SE"));
              setVisible((v) => v.filter((x) => x.key !== n.key));
            }}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
