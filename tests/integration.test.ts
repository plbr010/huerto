import { describe, expect, it } from "vitest";
import { asService, asSubscriber } from "@/lib/server/db";
import { accessStatus, consumeAccessToken, issueAccessToken, processEvent, sign, verifySignature } from "@/lib/server/integration";
import { getProfile } from "@/lib/server/app";
import { activeSubscriber, evt } from "./helpers";

describe("signatures", () => {
  it("accepts a valid signature and rejects tampering, wrong secrets and replays", () => {
    const body = JSON.stringify({ a: 1 });
    const h = sign("s3cret", body);
    expect(verifySignature("s3cret", body, h)).toBe(true);
    expect(verifySignature("s3cret", body + " ", h)).toBe(false);
    expect(verifySignature("other", body, h)).toBe(false);
    expect(verifySignature("s3cret", body, null)).toBe(false);
    const old = sign("s3cret", body, Math.floor(Date.now() / 1000) - 3600);
    expect(verifySignature("s3cret", body, old)).toBe(false);
    expect(verifySignature("", body, h)).toBe(false);
  });
});

describe("access events", () => {
  it("is idempotent for duplicate event ids", async () => {
    const e = evt("access.granted", "dup-1", new Date().toISOString(), { current_period_end: new Date(Date.now() + 864e5).toISOString() });
    const a = await asService((q) => processEvent(q, e));
    const b = await asService((q) => processEvent(q, e));
    expect(a.outcome).toBe("applied");
    expect(b.outcome).toBe("duplicate");
  });

  it("ignores an older event that arrives late (out of order)", async () => {
    const t0 = Date.now();
    const exp = evt("access.expired", "ooo-1", new Date(t0).toISOString());
    const grantedEarlier = evt("access.granted", "ooo-1", new Date(t0 - 60_000).toISOString(), { current_period_end: new Date(t0 + 864e5).toISOString() });
    const r1 = await asService((q) => processEvent(q, exp));
    const r2 = await asService((q) => processEvent(q, grantedEarlier));
    expect(r1.outcome).toBe("applied");
    expect(r2.outcome).toBe("stale");
    const st = await asService((q) => accessStatus(q, r1.subscriberId, new Date()));
    expect(st.status).toBe("expired");
  });

  it("distinguishes pending, active and expired; an active period that ended counts as expired", async () => {
    const t = Date.now();
    const p = await asService((q) => processEvent(q, evt("access.pending", "st-1", new Date(t - 3000).toISOString())));
    expect((await asService((q) => accessStatus(q, p.subscriberId, new Date()))).status).toBe("pending");
    await asService((q) => processEvent(q, evt("access.granted", "st-1", new Date(t - 2000).toISOString(), { current_period_end: new Date(t + 7 * 864e5).toISOString() })));
    expect((await asService((q) => accessStatus(q, p.subscriberId, new Date()))).status).toBe("active");
    expect((await asService((q) => accessStatus(q, p.subscriberId, new Date(t + 8 * 864e5)))).status).toBe("expired");
  });

  it("access links are single-use", async () => {
    await activeSubscriber("link-1");
    const issued = await asService((q) => issueAccessToken(q, "link-1"));
    expect(issued).not.toBeNull();
    const first = await asService((q) => consumeAccessToken(q, issued!.token));
    const second = await asService((q) => consumeAccessToken(q, issued!.token));
    expect(first).toBeTruthy();
    expect(second).toBeNull();
    expect(await asService((q) => issueAccessToken(q, "nobody"))).toBeNull();
  });

  it("applies quiz preferences, but never over the subscriber's own edits", async () => {
    const sid = await activeSubscriber("quiz-1", { diet: "vegan", allergens: ["peanuts"], household: 3 });
    const p = await asSubscriber(sid, (q) => getProfile(q, sid));
    expect(p.diet).toBe("vegan");
    expect(p.allergens).toEqual(["peanuts"]);
    await asSubscriber(sid, (q) => q.query("update profiles set user_edited_at = now(), diet = 'vegetarian' where subscriber_id = $1", [sid]));
    const r = await asService((q) => processEvent(q, evt("quiz.completed", "quiz-1", new Date().toISOString(), { quiz: { diet: "mostly_plant" } })));
    expect(r.outcome).toBe("ignored");
    expect((await asSubscriber(sid, (q) => getProfile(q, sid))).diet).toBe("vegetarian");
  });
});

describe("row level security", () => {
  it("a subscriber cannot read or write another subscriber's rows", async () => {
    const a = await activeSubscriber("rls-a");
    const b = await activeSubscriber("rls-b");
    await asSubscriber(a, (q) => q.query("insert into checkins (subscriber_id, day, energy) values ($1, '2026-01-01', 4)", [a]));
    const seenByB = await asSubscriber(b, (q) => q.query("select * from checkins"));
    expect(seenByB).toHaveLength(0);
    const profilesSeenByB = await asSubscriber(b, (q) => q.query<{ subscriber_id: string }>("select subscriber_id from profiles"));
    expect(profilesSeenByB.map((r) => r.subscriber_id)).toEqual([b]);
    await expect(asSubscriber(b, (q) => q.query("insert into checkins (subscriber_id, day) values ($1, '2026-01-02')", [a]))).rejects.toThrow();
    await expect(asSubscriber(b, (q) => q.query("select * from sessions"))).rejects.toThrow();
    await expect(asSubscriber(b, (q) => q.query("update entitlements set status = 'active'"))).rejects.toThrow();
    await expect(asSubscriber(b, (q) => q.query("update assistant_usage set requests = 0"))).rejects.toThrow();
  });
});
