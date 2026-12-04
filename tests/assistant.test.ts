import { afterEach, describe, expect, it } from "vitest";
import { asService, asSubscriber } from "@/lib/server/db";
import { ensureWeek, getCatalog, getProfile, recipeState, toPrefs } from "@/lib/server/app";
import { blockReason } from "@/lib/engine/plan";
import { AssistantLimit, applyProposal, clearHistory, costMicroUsd, getProposals, listMessages, sendMessage, undoProposal } from "@/lib/server/assistant";
import { runTool } from "@/lib/server/assistant/tools";
import { activeSubscriber } from "./helpers";

const now = () => new Date();

describe("assistant (simulated mode)", () => {
  afterEach(() => {
    delete process.env.ASSISTANT_DAILY_REQUESTS;
    delete process.env.ASSISTANT_MONTHLY_BUDGET_USD;
  });

  it("answers from catalog data, labels the reply as simulated and stores it privately", async () => {
    const sid = await activeSubscriber("asst-1", { diet: "vegan", allergens: ["gluten"], locale: "es-ES" });
    const reply = await sendMessage(sid, "¿Qué puedo cocinar con garbanzos?", "es", now());
    expect(reply.simulated).toBe(true);
    expect(reply.cards!.length).toBeGreaterThan(0);
    const cat = await getCatalog();
    const p = await asSubscriber(sid, (q) => getProfile(q, sid));
    for (const c of reply.cards!) {
      const r = cat.recipes.get(c.id)!;
      expect(r).toBeTruthy(); // real catalog item
      expect(blockReason(r, toPrefs(p), { hidden: new Set() })).toBeNull(); // respects hard filters
    }
    const msgs = await listMessages(sid);
    expect(msgs.map((m) => m.role)).toEqual(["user", "assistant"]);
    // Usage counters: numbers only, simulated requests cost nothing.
    const [u] = await asService((q) => q.query<{ requests: number; simulated_requests: number; cost_microusd: string }>("select requests, simulated_requests, cost_microusd::text from assistant_usage where subscriber_id = $1", [sid]));
    expect(u).toMatchObject({ requests: 1, simulated_requests: 1, cost_microusd: "0" });
  });

  it("applies a swap proposal once (idempotent) through the app's own mutation, and undoes it", async () => {
    const sid = await activeSubscriber("asst-2", { diet: "vegetarian" });
    const week = await ensureWeek(sid, now());
    const reply = await sendMessage(sid, "Something quicker for dinner tonight?", "en", now());
    expect(reply.proposals).toHaveLength(1);
    const id = reply.proposals![0];
    const p = (await getProposals(sid, [id])).get(id)!;
    expect(p.kind).toBe("swap");
    const before = week.items.find((i) => i.id === p.payload.itemId)!;
    expect(await applyProposal(sid, id)).toBe("applied");
    expect(await applyProposal(sid, id)).toBe("already"); // double tap does nothing
    const after = (await ensureWeek(sid, now())).items.find((i) => i.id === p.payload.itemId)!;
    expect(after.recipe_id).toBe(p.payload.recipeId);
    expect(after.previous_recipe_id).toBe(before.recipe_id);
    await undoProposal(sid, id);
    await undoProposal(sid, id); // idempotent
    const undone = (await ensureWeek(sid, now())).items.find((i) => i.id === p.payload.itemId)!;
    expect(undone.recipe_id).toBe(before.recipe_id);
  });

  it("refuses proposals that break hard filters and never touches another subscriber's plan", async () => {
    const sid = await activeSubscriber("asst-3", { diet: "vegan", allergens: ["soy"] });
    const other = await activeSubscriber("asst-4");
    const otherWeek = await ensureWeek(other, now());
    await ensureWeek(sid, now());
    const cat = await getCatalog();
    const soy = [...cat.recipes.values()].find((r) => r.allergens.includes("soy") && r.mealTypes.includes("dinner"))!;
    const ctx = { sid, lang: "en" as const, now: now(), cards: [], proposals: [] as string[] };
    const mine = (await runTool("get_plan", {}, ctx)) as { meals: { plan_item_id: string }[] };
    const blocked = (await runTool("propose_swap", { plan_item_id: mine.meals[0].plan_item_id, recipe_id: soy.id }, ctx)) as { error?: string };
    expect(blocked.error).toMatch(/not allowed/);
    const foreign = (await runTool("propose_swap", { plan_item_id: otherWeek.items[0].id, recipe_id: otherWeek.items[1].recipe_id }, ctx)) as { error?: string };
    expect(foreign.error).toBe("unknown plan_item_id"); // RLS + explicit owner check
    expect(ctx.proposals).toHaveLength(0);
  });

  it("applies a favourite proposal with the same mutation as the UI", async () => {
    const sid = await activeSubscriber("asst-5", { diet: "vegan" });
    const reply = await sendMessage(sid, "ideas with chickpeas", "en", now());
    const id = reply.proposals![0];
    const p = (await getProposals(sid, [id])).get(id)!;
    await applyProposal(sid, id);
    expect((await recipeState(sid, p.payload.recipeId)).favorite).toBe(true);
    await undoProposal(sid, id);
    expect((await recipeState(sid, p.payload.recipeId)).favorite).toBe(false);
  });

  it("enforces message length, daily requests and monthly budget", async () => {
    const sid = await activeSubscriber("asst-6");
    await expect(sendMessage(sid, "x".repeat(601), "en", now())).rejects.toBeInstanceOf(AssistantLimit);
    process.env.ASSISTANT_DAILY_REQUESTS = "1";
    await sendMessage(sid, "hello", "en", now());
    await expect(sendMessage(sid, "hello again", "en", now())).rejects.toMatchObject({ code: "limitDaily" });
    process.env.ASSISTANT_DAILY_REQUESTS = "100";
    process.env.ASSISTANT_MONTHLY_BUDGET_USD = "0.000001";
    await asService((q) => q.query("update assistant_usage set cost_microusd = 5 where subscriber_id = $1", [sid]));
    await expect(sendMessage(sid, "and again", "en", now())).rejects.toMatchObject({ code: "limitBudget" });
  });

  it("deletes the chat history on request", async () => {
    const sid = await activeSubscriber("asst-7");
    await sendMessage(sid, "hello", "en", now());
    await clearHistory(sid);
    expect(await listMessages(sid)).toHaveLength(0);
  });

  it("computes cost from token counts", () => {
    expect(costMicroUsd({ input: 1_000_000, output: 0 })).toBe(100_000); // $0.10 / MTok input
    expect(costMicroUsd({ input: 0, output: 1_000_000 })).toBe(500_000); // $0.50 / MTok output
  });
});

describe("ingredient detection for the simulated assistant", async () => {
  const { findIngredient } = await import("@/lib/server/assistant/tools");
  it.each([
    ["¿Qué puedo cocinar con garbanzos?", "chickpeas"],
    ["ideas with chickpeas", "chickpeas"],
    ["Something quicker for dinner tonight?", undefined],
    ["Is today's workout OK for sore knees?", undefined],
    ["I want to wait", undefined],
  ])("%s → %s", (text, id) => {
    expect(findIngredient(text)).toBe(id);
  });
});
