import "server-only";
import { cache } from "react";
import { translator, type T } from "../i18n";
import { langFromLocale } from "../i18n";
import type { Lang, Units } from "../format";
import { getProfile, type Profile } from "./app";
import { asSubscriber } from "./db";
import { requireActive, type Viewer } from "./session";

export interface AppContext extends Viewer {
  profile: Profile;
  lang: Lang;
  units: Units;
  t: T;
}

/** Per-request: verified active subscriber + their profile and language. */
export const getContext = cache(async (): Promise<AppContext> => {
  const v = await requireActive();
  const profile = await asSubscriber(v.subscriberId, (q) => getProfile(q, v.subscriberId));
  const lang = langFromLocale(profile.locale);
  return { ...v, profile, lang, units: profile.units, t: translator(lang) };
});
