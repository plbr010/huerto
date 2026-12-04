import { notFound } from "next/navigation";
import { GUIDES } from "../../../../../content/guides";
import { Notice, PageHeader } from "@/components/ui";
import { trackEvent } from "@/lib/server/app";
import { getContext } from "@/lib/server/context";

export const metadata = { title: "Guide" };

export default async function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  const { subscriberId: sid, t, lang } = await getContext();
  const { slug } = await params;
  const g = GUIDES.find((x) => x.slug === slug);
  if (!g) notFound();
  await trackEvent(sid, "guide_opened");
  return (
    <article className="max-w-prose">
      <PageHeader title={g.title[lang]} subtitle={`${g.summary[lang]} · ${t("guides.minRead", { n: g.minutes })}`} back={{ href: "/guides", label: t("guides.title") }} />
      {g.sections.map((s, i) => (
        <section key={i} className="mb-6">
          <h2 className="mb-2 text-xl font-semibold">{s.heading[lang]}</h2>
          {s.body.map((p, j) => (
            <p key={j} className="mb-3 text-lg leading-relaxed">
              {p[lang]}
            </p>
          ))}
        </section>
      ))}
      <Notice tone="warn">{t("guides.disclaimer")}</Notice>
    </article>
  );
}
