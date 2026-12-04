import { Chat, type ChatMessage } from "./chat";
import { Notice, PageHeader } from "@/components/ui";
import type { Key } from "@/lib/i18n";
import { getCatalog } from "@/lib/server/app";
import { getProposals, listMessages, MAX_INPUT_CHARS } from "@/lib/server/assistant";
import { getContext } from "@/lib/server/context";
import { env } from "@/lib/server/env";

export const metadata = { title: "Assistant" };

export default async function AssistantPage() {
  const { subscriberId: sid, t, lang } = await getContext();
  const [rows, cat] = await Promise.all([listMessages(sid), getCatalog()]);
  const proposals = await getProposals(sid, rows.flatMap((r) => r.content.proposals ?? []));
  const messages: ChatMessage[] = rows.map((r) => ({
    id: r.id,
    role: r.role,
    text: r.content.text,
    simulated: !!r.content.simulated,
    cards: (r.content.cards ?? [])
      .map((c) => {
        if (c.kind === "recipe") {
          const x = cat.recipes.get(c.id);
          return x ? { href: `/recipe/${x.id}`, title: x.title[lang], meta: t("common.min", { n: x.totalMin }) } : null;
        }
        const x = cat.exercises.get(c.id);
        return x ? { href: `/move/exercise/${x.id}`, title: x.title[lang], meta: t(`level.${x.level}`) } : null;
      })
      .filter((c) => c !== null),
    proposals: (r.content.proposals ?? [])
      .map((id) => proposals.get(id))
      .filter((p) => !!p)
      .map((p) => {
        const title = cat.recipes.get(p.payload.recipeId)?.title[lang] ?? "";
        const label =
          p.kind === "swap"
            ? t("assistant.proposal.swap", { slot: t(`slot.${p.payload.slot ?? "dinner"}` as Key).toLowerCase(), day: t(`day.${p.payload.day ?? 0}` as Key).toLowerCase(), title })
            : t("assistant.proposal.favorite", { title });
        return { id: p.id, label, status: p.status };
      }),
  }));
  const keys: Key[] = ["assistant.placeholder", "assistant.send", "assistant.sending", "assistant.simulatedBadge", "assistant.clear", "assistant.clearConfirm", "assistant.apply", "assistant.applied", "assistant.undo", "assistant.undone", "assistant.limitDaily", "assistant.limitBudget", "assistant.limitRate", "assistant.error", "assistant.empty", "assistant.suggest1", "assistant.suggest2", "assistant.suggest3", "common.error"];
  const labels = Object.fromEntries(keys.map((k) => [k, t(k)])) as Record<Key, string>;
  labels["assistant.tooLong"] = t("assistant.tooLong", { n: MAX_INPUT_CHARS });
  return (
    <>
      <PageHeader title={t("assistant.title")} subtitle={t("assistant.intro")} back={{ href: "/more", label: t("nav.more") }} />
      {env.assistantMock && (
        <div className="mb-3">
          <Notice tone="accent" role="status">
            {t("assistant.simulated")}
          </Notice>
        </div>
      )}
      <Chat messages={messages} labels={labels} maxChars={MAX_INPUT_CHARS} />
      <p className="mt-4 text-xs text-muted">{t("assistant.privacy")}</p>
    </>
  );
}
