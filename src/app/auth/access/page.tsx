import { brand } from "@/brand";
import { btn } from "@/components/ui";
import { translator } from "@/lib/i18n";
import { requestLang } from "@/lib/request-lang";

export const metadata = { title: "Access", referrer: "no-referrer" as const };

/** Landing page of the one-time access link. Reading it consumes nothing; the button does. */
export default async function AccessLinkPage({ searchParams }: PageProps<"/auth/access">) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token.slice(0, 200) : "";
  const lang = await requestLang();
  const t = translator(lang);
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-12">
      <p className="font-serif text-3xl font-semibold text-brand">{brand.name}</p>
      <p className="mt-1 text-muted">{brand.tagline[lang]}</p>
      <form method="post" action="/auth/session" className="mt-8 rounded-2xl border border-line bg-card p-5">
        <h1 className="text-xl font-semibold">{t("access.title")}</h1>
        <p className="mt-2">{t(token ? "access.continueText" : "access.link_invalid")}</p>
        {token && (
          <>
            <input type="hidden" name="token" value={token} />
            <button type="submit" className={`${btn.primary} mt-4 w-full`} autoFocus>
              {t("access.continue")} →
            </button>
          </>
        )}
      </form>
    </main>
  );
}
