import { NextResponse, type NextRequest } from "next/server";
import { asService } from "@/lib/server/db";
import { sha256 } from "@/lib/server/integration";
import { SESSION_COOKIE } from "@/lib/server/session";

export async function POST(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) await asService((q) => q.query("delete from sessions where token_hash = $1", [sha256(token)]));
  const res = NextResponse.redirect(new URL("/access?status=signed_out", request.url), 303);
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
