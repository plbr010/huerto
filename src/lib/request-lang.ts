import "server-only";
import { cookies, headers } from "next/headers";
import type { Lang } from "./format";

/** Language before we know the subscriber: saved cookie, then Accept-Language. Not personal data. */
export const LANG_COOKIE = "greendiet_lang";

export async function requestLang(): Promise<Lang> {
  const c = (await cookies()).get(LANG_COOKIE)?.value;
  if (c === "es" || c === "en") return c;
  const al = (await headers()).get("accept-language") ?? "";
  return /^\s*es\b/i.test(al) ? "es" : "en";
}
