import { notFound } from "next/navigation";
import { GENTLE_MAP } from "../../../../../../content/gentle";
import { GuidedTimer } from "@/components/guided-timer";
import { Notice, PageHeader } from "@/components/ui";
import { getContext } from "@/lib/server/context";

export const metadata = { title: "Gentle session" };

export default async function GentlePage({ params }: PageProps<"/move/gentle/[id]">) {
  const { t, lang } = await getContext();
  const { id } = await params;
  const g = GENTLE_MAP.get(id);
  if (!g) notFound();
  return (
    <>
      <PageHeader title={g.title[lang]} subtitle={`${t(`gentle.${g.kind}`)} · ${t("common.min", { n: g.minutes })}`} back={{ href: "/move#gentle", label: t("move.title") }} />
      <p className="mb-4">{g.intro[lang]}</p>
      <GuidedTimer
        steps={g.steps.map((s, i) => ({ title: `${i + 1}`, detail: s[lang], seconds: s.seconds }))}
        focus="mobility"
        labels={{ start: t("move.playerStart"), pause: t("move.playerPause"), next: t("move.playerNext"), done: t("move.playerDone"), title: t("move.player"), restLabel: "" }}
      />
      <ol className="mt-6 list-decimal space-y-2 pl-5">
        {g.steps.map((s, i) => (
          <li key={i}>
            {s[lang]} <span className="text-sm text-muted tabular">({Math.round(s.seconds / 6) / 10} min)</span>
          </li>
        ))}
      </ol>
      <div className="mt-6">
        <Notice tone="warn">{t("move.safety")}</Notice>
      </div>
    </>
  );
}
