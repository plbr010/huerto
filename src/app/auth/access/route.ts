import { NextResponse, type NextRequest } from "next/server";
import { asService } from "@/lib/server/db";
import { consumeAccessToken, createSession } from "@/lib/server/integration";
import { SESSION_COOKIE } from "@/lib/server/session";

/** Exchanges a one-time access token for an HttpOnly session cookie. */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  const session = await asService(async (q) => {
    const sid = await consumeAccessToken(q, token);
    return sid ? createSession(q, sid) : null;
  });
  if (!session) return NextResponse.redirect(new URL("/access?status=link_invalid", request.url));
  const res = NextResponse.redirect(new URL("/today", request.url));
  res.cookies.set(SESSION_COOKIE, session.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: session.expiresAt,
  });
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}
