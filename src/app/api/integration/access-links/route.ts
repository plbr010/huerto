import { NextResponse } from "next/server";
import { z } from "zod";
import { asService } from "@/lib/server/db";
import { env } from "@/lib/server/env";
import { issueAccessToken, SIGNATURE_HEADER, verifySignature } from "@/lib/server/integration";

const bodySchema = z.object({ external_id: z.string().min(1).max(200) });

/** Signed: returns a one-time, 15-minute login URL that the partner shows or emails. */
export async function POST(request: Request) {
  const body = await request.text();
  if (!verifySignature(env.funnelSecret, body, request.headers.get(SIGNATURE_HEADER))) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 401 });
  }
  let parsed;
  try {
    parsed = bodySchema.safeParse(JSON.parse(body));
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  if (!parsed.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const issued = await asService((q) => issueAccessToken(q, parsed.data.external_id));
  if (!issued) return NextResponse.json({ error: "unknown_subscriber" }, { status: 404 });
  const url = new URL("/auth/access", env.appUrl);
  url.searchParams.set("token", issued.token);
  return NextResponse.json({ url: url.toString(), expires_at: issued.expiresAt.toISOString() });
}
