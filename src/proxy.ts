import { NextResponse, type NextRequest } from "next/server";

/**
 * Runs before every page. Two jobs only:
 * 1. Optimistic gate: app pages without a session cookie go straight to /access.
 *    The real check (session + active entitlement) happens on the server in every page and action.
 * 2. Security headers.
 */
const APP_PREFIXES = ["/today", "/week", "/swap", "/explore", "/recipe", "/shopping", "/move", "/progress", "/guides", "/review", "/assistant", "/settings", "/more", "/welcome"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApp = APP_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (isApp && !request.cookies.has("greendiet_session")) {
    return withHeaders(NextResponse.redirect(new URL("/access", request.url)));
  }
  return withHeaders(NextResponse.next());
}

function withHeaders(res: NextResponse) {
  const dev = process.env.NODE_ENV !== "production";
  res.headers.set(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      `connect-src 'self'${dev ? " ws:" : ""}`,
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; "),
  );
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), screen-wake-lock=(self)");
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/).*)"],
};
