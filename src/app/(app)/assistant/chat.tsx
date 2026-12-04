"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { applyProposalAction, clearAssistantAction, sendAssistantAction, undoProposalAction } from "./actions";
import type { Key } from "@/lib/i18n";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  simulated: boolean;
  cards: { href: string; title: string; meta: string }[];
  proposals: { id: string; label: string; status: "pending" | "applied" | "undone" | "expired" }[];
}

export function Chat({ messages, labels, maxChars }: { messages: ChatMessage[]; labels: Record<Key, string>; maxChars: number }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [optimistic, setOptimistic] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages.length, optimistic]);

  const errorText = (code: string) => labels[`assistant.${code}` as Key] ?? labels["assistant.error"];

  const send = (value: string) => {
    const v = value.trim();
    if (!v || pending) return;
    setError(null);
    setOptimistic(v);
    setText("");
    start(async () => {
      const r = await sendAssistantAction(v);
      setOptimistic(null);
      if (!r.ok) {
        setError(errorText(r.code));
        setText(v);
      }
    });
  };

  const act = (fn: () => Promise<{ ok: boolean; code?: string }>) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) setError(labels[`err.${r.code}` as Key] ?? labels["common.error"]);
    });

  return (
    <div>
      <div role="log" aria-live="polite" aria-relevant="additions" className="space-y-3">
        {messages.length === 0 && !optimistic && (
          <div className="rounded-2xl border border-dashed border-line p-4">
            <p className="text-sm text-muted">{labels["assistant.empty"]}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(["assistant.suggest1", "assistant.suggest2", "assistant.suggest3"] as const).map((k) => (
                <button key={k} type="button" onClick={() => send(labels[k])} className="min-h-11 rounded-full border border-brand/30 bg-card px-3 text-sm text-brand hover:bg-brand-soft">
                  {labels[k]}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={m.role === "user" ? "flex justify-end" : ""}>
            <div className={`max-w-[90%] rounded-2xl px-4 py-3 ${m.role === "user" ? "bg-brand text-white" : "border border-line bg-card"}`}>
              {m.role === "assistant" && m.simulated && <span className="mb-1 inline-block rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-[#7a3517]">{labels["assistant.simulatedBadge"]}</span>}
              <p className="whitespace-pre-wrap">{m.text}</p>
              {m.cards.length > 0 && (
                <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                  {m.cards.map((c) => (
                    <li key={c.href}>
                      <Link href={c.href} className="block rounded-xl border border-line bg-paper px-3 py-2 hover:border-brand/40">
                        <span className="block font-serif text-ink">{c.title}</span>
                        <span className="text-xs text-muted">{c.meta}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {m.proposals.map((p) => (
                <div key={p.id} className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-brand-soft px-3 py-2 text-sm text-brand">
                  <span className="flex-1">{p.label}</span>
                  {p.status === "pending" && (
                    <button type="button" disabled={pending} onClick={() => act(() => applyProposalAction(p.id))} className="min-h-11 rounded-full bg-brand px-4 font-semibold text-white disabled:opacity-60">
                      {labels["assistant.apply"]}
                    </button>
                  )}
                  {p.status === "applied" && (
                    <>
                      <span className="font-semibold">✓ {labels["assistant.applied"]}</span>
                      <button type="button" disabled={pending} onClick={() => act(() => undoProposalAction(p.id))} className="min-h-11 rounded-full px-3 font-semibold underline underline-offset-4">
                        {labels["assistant.undo"]}
                      </button>
                    </>
                  )}
                  {p.status === "undone" && <span>↶ {labels["assistant.undone"]}</span>}
                  {p.status === "expired" && <span>{labels["common.error"]}</span>}
                </div>
              ))}
            </div>
          </div>
        ))}
        {optimistic && (
          <>
            <div className="flex justify-end">
              <div className="max-w-[90%] rounded-2xl bg-brand px-4 py-3 text-white opacity-80">{optimistic}</div>
            </div>
            <p className="text-sm text-muted" role="status">
              {labels["assistant.sending"]}
            </p>
          </>
        )}
        <div ref={end} />
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-warn-soft px-4 py-2 text-sm text-warn">
          {error}
        </p>
      )}
      <form
        className="sticky bottom-20 mt-4 flex gap-2 bg-paper py-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
      >
        <label htmlFor="chat-input" className="sr-only">
          {labels["assistant.placeholder"]}
        </label>
        <input
          id="chat-input"
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, maxChars))}
          maxLength={maxChars}
          placeholder={labels["assistant.placeholder"]}
          autoComplete="off"
          className="min-h-12 flex-1 rounded-full border border-line bg-card px-4 text-base"
        />
        <button type="submit" disabled={pending || !text.trim()} className="min-h-12 rounded-full bg-brand px-5 font-semibold text-white disabled:opacity-50">
          {labels["assistant.send"]}
        </button>
      </form>
      {messages.length > 0 && (
        <button
          type="button"
          className="mt-2 min-h-11 text-sm font-semibold text-[#9b2c1f] underline underline-offset-4"
          onClick={() => {
            if (window.confirm(labels["assistant.clearConfirm"])) act(() => clearAssistantAction());
          }}
        >
          {labels["assistant.clear"]}
        </button>
      )}
    </div>
  );
}
