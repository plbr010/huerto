import { asService } from "@/lib/server/db";
import { processEvent, type IntegrationEvent } from "@/lib/server/integration";

let n = 0;
export function evt(type: IntegrationEvent["type"], ext: string, occurredAt: string, data: IntegrationEvent["data"] = {}): IntegrationEvent {
  return { event_id: `evt_test_${Date.now()}_${n++}`, type, occurred_at: occurredAt, subscriber: { external_id: ext }, data };
}

/** Create an active subscriber through the real event path and return its id. */
export async function activeSubscriber(ext: string, quiz?: NonNullable<IntegrationEvent["data"]["quiz"]>) {
  const end = new Date(Date.now() + 30 * 86_400_000).toISOString();
  const a = await asService((q) => processEvent(q, evt("access.granted", ext, new Date(Date.now() - 60_000).toISOString(), { current_period_end: end })));
  if (quiz) await asService((q) => processEvent(q, evt("quiz.completed", ext, new Date(Date.now() - 30_000).toISOString(), { quiz })));
  return a.subscriberId;
}
