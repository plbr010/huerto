import { NextResponse } from "next/server";
import { asService } from "@/lib/server/db";
import { env } from "@/lib/server/env";
import { eventSchema, processEvent, SIGNATURE_HEADER, verifySignature } from "@/lib/server/integration";

/** Signed server-to-server endpoint for the funnel partner. Never called from a browser. */
export async function POST(request: Request) {
  const body = await request.text();
  if (body.length > 64_000) return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
  if (!verifySignature(env.funnelSecret, body, request.headers.get(SIGNATURE_HEADER))) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 401 });
  }
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const parsed = eventSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_event", issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, { status: 400 });
  }
  const { outcome } = await asService((q) => processEvent(q, parsed.data));
  return NextResponse.json({ ok: true, event_id: parsed.data.event_id, outcome });
}
