import { NextResponse, type NextRequest } from "next/server";
import { asService } from "@/lib/server/db";
import { consumeAccessToken, createSession } from "@/lib/server/integration";
import { LANG_COOKIE } from "@/lib/request-lang";
import { SESSION_COOKIE } from "@/lib/server/session";

/**
 * Exchanges a one-time access token for an HttpOnly session cookie.
 * POST only: the emailed link (GET /auth/access?token=…) renders a confirmation page, so link
 * scanners and prefetchers that follow GET links cannot burn the token.
 */
export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  const token = String(form?.get("token") ?? "");
  const session = token
    ? await asService(async (q) => {
        const sid = await consumeAccessToken(q, token);
        if (!sid) return null;
        const [p] = await q.query<{ locale: string }>("select locale from profiles where subscriber_id = $1", [sid]);
        return { ...(await createSession(q, sid)), lang: p?.locale?.startsWith("es") ? "es" : "en" };
      })
    : null;
  if (!session) return NextResponse.redirect(new URL("/access?status=link_invalid", request.url), 303);
  const res = NextResponse.redirect(new URL("/today", request.url), 303);
  res.cookies.set(SESSION_COOKIE, session.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: session.expiresAt,
  });
  res.cookies.set(LANG_COOKIE, session.lang, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}
