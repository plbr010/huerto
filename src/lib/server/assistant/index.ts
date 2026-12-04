/**
 * In-app assistant (section 10).
 * - Anthropic Messages API, called only from the server; key and model come from env.
 * - Manual tool loop over server-side tools bound to the verified subscriber.
 * - Limits: message length, per-minute rate, daily requests, monthly cost budget per subscriber.
 * - Context trimming: only the last few text turns are replayed, capped in characters.
 * - Metrics: token counts and cost per subscriber/day. Message text is never logged.
 * - Simulated mode (no key, or ASSISTANT_MOCK=true): deterministic answers built from the same
 *   tools, clearly labelled as simulated in the UI and in stored messages.
 */
import Anthropic from "@anthropic-ai/sdk";
import { INGREDIENTS } from "../../../../content/source/ingredients";
import type { Lang } from "../../format";
import { getCatalog, setFavorite, swapItem, trackEvent, undoSwap, UserError } from "../app";
import { asService, asSubscriber } from "../db";
import { env } from "../env";
import { findIngredient, runTool, TOOLS, type ToolContext } from "./tools";

export const MAX_INPUT_CHARS = 600;
const MAX_HISTORY_MESSAGES = 8;
const MAX_HISTORY_CHARS = 4000;
const MAX_TOOL_ROUNDS = 5;
const MAX_OUTPUT_TOKENS = 700;
const PER_MINUTE = 5;

/** USD per million tokens for the default model (claude-haiku-5-5, prompts ≤ 100K tokens). */
export const PRICE = { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01 };

export class AssistantLimit extends Error {
  constructor(public code: "limitDaily" | "limitBudget" | "limitRate" | "tooLong" | "empty") {
    super(code);
  }
}

export interface AssistantContent {
  text: string;
  cards?: { kind: "recipe" | "exercise"; id: string }[];
  proposals?: string[];
  simulated?: boolean;
}

export const SYSTEM_PROMPT = `You are the in-app assistant of a subscription app for plant-forward eating, gentle movement and habits.
Reply in the subscriber's language (given below). Be warm, practical and brief: at most 120 words, plain sentences, no headings.

Rules:
- Use tools to look things up. Recommend only recipes and exercises returned by tools; never invent recipes, ingredients or exercises.
- Show the 1–3 items you recommend with show_cards.
- To change the plan, call propose_swap (or propose_favorite). Changes only happen when the subscriber taps Apply; say so. You cannot change preferences: point to Preferences in the app instead.
- The app always enforces diet, allergens and excluded ingredients. Never suggest working around them.
- You are not a doctor, dietitian or physiotherapist. For pain, injuries, medical conditions, pregnancy, eating disorders or medication, give general safe options from the app (easier exercises, gentle sessions) and suggest talking to a professional. No diagnoses, no weight-loss targets, no calorie prescriptions.
- Do not ask for or repeat personal data such as weight, health details, email or phone.
- If a request is unrelated to food, movement, habits or using the app, say briefly what you can help with.`;

// ── Limits and usage ────────────────────────────────────────────────────────
const today = (d: Date) => d.toISOString().slice(0, 10);

async function checkLimits(sid: string, now: Date) {
  const r = await asService(async (q) => {
    const [d] = await q.query<{ requests: number }>("select requests from assistant_usage where subscriber_id = $1 and day = $2", [sid, today(now)]);
    const [m] = await q.query<{ cost: string }>("select coalesce(sum(cost_microusd), 0)::text as cost from assistant_usage where subscriber_id = $1 and date_trunc('month', day) = date_trunc('month', $2::date)", [sid, today(now)]);
    const [rate] = await q.query<{ n: number }>("select count(*)::int as n from assistant_messages where subscriber_id = $1 and role = 'user' and created_at > now() - interval '60 seconds'", [sid]);
    return { requests: d?.requests ?? 0, monthCostUsd: Number(m.cost) / 1e6, lastMinute: rate.n };
  });
  if (r.lastMinute >= PER_MINUTE) throw new AssistantLimit("limitRate");
  if (r.requests >= env.assistantDailyRequests) throw new AssistantLimit("limitDaily");
  if (r.monthCostUsd >= env.assistantMonthlyBudgetUsd) throw new AssistantLimit("limitBudget");
}

export function costMicroUsd(u: { input: number; output: number; cacheWrite?: number; cacheRead?: number }) {
  return Math.round(u.input * PRICE.input + u.output * PRICE.output + (u.cacheWrite ?? 0) * PRICE.cacheWrite + (u.cacheRead ?? 0) * PRICE.cacheRead);
}

async function recordUsage(sid: string, now: Date, u: { input: number; output: number; cacheWrite: number; cacheRead: number; simulated: boolean }) {
  const cost = u.simulated ? 0 : costMicroUsd(u);
  await asService((q) =>
    q.query(
      `insert into assistant_usage (subscriber_id, day, requests, input_tokens, output_tokens, cost_microusd, simulated_requests) values ($1, $2, 1, $3, $4, $5, $6)
       on conflict (subscriber_id, day) do update set requests = assistant_usage.requests + 1, input_tokens = assistant_usage.input_tokens + excluded.input_tokens,
         output_tokens = assistant_usage.output_tokens + excluded.output_tokens, cost_microusd = assistant_usage.cost_microusd + excluded.cost_microusd,
         simulated_requests = assistant_usage.simulated_requests + excluded.simulated_requests`,
      [sid, today(now), u.input + u.cacheWrite + u.cacheRead, u.output, cost, u.simulated ? 1 : 0],
    ),
  );
}

// ── History ─────────────────────────────────────────────────────────────────
async function history(sid: string): Promise<Anthropic.MessageParam[]> {
  const rows = await asSubscriber(sid, (q) =>
    q.query<{ role: "user" | "assistant"; content: AssistantContent }>("select role, content from assistant_messages where subscriber_id = $1 order by created_at desc limit $2", [sid, MAX_HISTORY_MESSAGES]),
  );
  // Oldest first, text only, capped in size; must start with a user turn and alternate.
  const out: Anthropic.MessageParam[] = [];
  let chars = 0;
  for (const r of rows) {
    const text = (r.content.text ?? "").slice(0, 1200);
    if (chars + text.length > MAX_HISTORY_CHARS) break;
    chars += text.length;
    out.unshift({ role: r.role, content: text || "…" });
  }
  while (out.length && out[0].role !== "user") out.shift();
  const merged: Anthropic.MessageParam[] = [];
  for (const m of out) {
    const last = merged[merged.length - 1];
    if (last && last.role === m.role) last.content = `${last.content}\n\n${m.content}`;
    else merged.push({ ...m });
  }
  if (merged.length && merged[merged.length - 1].role === "user") merged.pop(); // previous turn failed: drop the dangling question
  return merged;
}

// ── Send ────────────────────────────────────────────────────────────────────
export async function sendMessage(sid: string, rawText: string, lang: Lang, now: Date): Promise<AssistantContent> {
  const text = rawText.replace(/\s+/g, " ").trim();
  if (!text) throw new AssistantLimit("empty");
  if (text.length > MAX_INPUT_CHARS) throw new AssistantLimit("tooLong");
  await checkLimits(sid, now);
  const prior = await history(sid);
  await asSubscriber(sid, (q) => q.query("insert into assistant_messages (subscriber_id, role, content) values ($1, 'user', $2)", [sid, JSON.stringify({ text })]));

  const ctx: ToolContext = { sid, lang, now, cards: [], proposals: [] };
  let reply: AssistantContent;
  const usage = { input: 0, output: 0, cacheWrite: 0, cacheRead: 0, simulated: env.assistantMock };
  if (env.assistantMock) {
    reply = { ...(await simulate(text, ctx)), simulated: true };
  } else {
    try {
      reply = await callModel(prior, text, ctx, usage);
    } finally {
      // Count the attempt even when the call fails, so retries cannot bypass the limits.
      if (!usage.simulated) await recordUsage(sid, now, usage);
    }
  }
  if (usage.simulated) await recordUsage(sid, now, usage);
  reply.cards = ctx.cards;
  reply.proposals = ctx.proposals;
  await asSubscriber(sid, (q) => q.query("insert into assistant_messages (subscriber_id, role, content) values ($1, 'assistant', $2)", [sid, JSON.stringify(reply)]));
  await trackEvent(sid, "assistant_message_sent", { simulated: !!reply.simulated });
  return reply;
}

let client: Anthropic | null = null;
function anthropic() {
  // ANTHROPIC_API_KEY (and optionally ANTHROPIC_BASE_URL) are read from the server environment.
  client ??= new Anthropic({ apiKey: env.anthropicApiKey, maxRetries: 2, timeout: 30_000 });
  return client;
}

export async function callModel(prior: Anthropic.MessageParam[], text: string, ctx: ToolContext, usage: { input: number; output: number; cacheWrite: number; cacheRead: number }): Promise<AssistantContent> {
  const system: Anthropic.TextBlockParam[] = [
    { type: "text", text: SYSTEM_PROMPT },
    { type: "text", text: `Subscriber language: ${ctx.lang === "es" ? "Spanish (Spain)" : "English (US)"}. Today is day ${(ctx.now.getUTCDay() + 6) % 7} of the week (0 = Monday).` },
  ];
  const messages: Anthropic.MessageParam[] = [...prior, { role: "user", content: text }];
  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const res = await anthropic().messages.create({
      model: env.anthropicModel,
      max_tokens: MAX_OUTPUT_TOKENS,
      system,
      tools: TOOLS,
      tool_choice: { type: "auto" },
      // Short, tool-driven answers: thinking off and low effort keep cost and latency down.
      thinking: { type: "disabled" },
      output_config: { effort: "low" },
      messages,
    });
    usage.input += res.usage.input_tokens;
    usage.output += res.usage.output_tokens;
    usage.cacheWrite += res.usage.cache_creation_input_tokens ?? 0;
    usage.cacheRead += res.usage.cache_read_input_tokens ?? 0;
    const said = res.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();
    if (res.stop_reason === "refusal") return { text: ctx.lang === "es" ? "No puedo ayudar con eso aquí. Puedo ayudarte con recetas, tu plan o tus entrenos." : "I can't help with that here. I can help with recipes, your plan or your workouts." };
    const calls = res.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    if (res.stop_reason !== "tool_use" || calls.length === 0) return { text: said || (ctx.lang === "es" ? "¿En qué más te ayudo?" : "What else can I help with?") };
    messages.push({ role: "assistant", content: res.content });
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const c of calls) {
      let out: unknown;
      try {
        out = await runTool(c.name, (c.input ?? {}) as Record<string, unknown>, ctx);
      } catch {
        out = { error: "tool failed" };
      }
      results.push({ type: "tool_result", tool_use_id: c.id, content: JSON.stringify(out).slice(0, 6000), is_error: !!(out as { error?: string })?.error });
    }
    messages.push({ role: "user", content: results });
  }
  return { text: ctx.lang === "es" ? "He reunido algunas opciones; échales un vistazo abajo." : "I've gathered a few options below." };
}

// ── Simulated mode ──────────────────────────────────────────────────────────
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export async function simulate(text: string, ctx: ToolContext): Promise<AssistantContent> {
  const t = norm(text);
  const es = ctx.lang === "es";
  const cat = await getCatalog();
  type Plan = { meals: { plan_item_id: string; meal: string; status: string; recipe_id: string; title?: string }[]; workouts: { exercise_ids: string[]; focus: string }[] };

  if (/knee|rodilla|back|espalda|pain|dolor|sore|molest|workout|entreno|ejercicio|exercise|easier|facil/.test(t)) {
    const plan = (await runTool("get_plan", {}, ctx)) as Plan;
    const ids = plan.workouts.flatMap((w) => w.exercise_ids);
    const easier = ids.map((id) => cat.exercises.get(id)?.easier).filter((x): x is string => !!x && cat.exercises.has(x));
    const pick = [...new Set(easier)].slice(0, 3);
    if (pick.length) await runTool("show_cards", { exercise_ids: pick }, ctx);
    const gentle = es ? "Las sesiones suaves de Moverse (movilidad o alivio lumbar) también son una buena opción." : "The gentle sessions under Move (mobility or lower back relief) are also a good option.";
    return {
      text: pick.length
        ? es
          ? `Para hoy tienes versiones más fáciles de algunos ejercicios; te las dejo abajo. ${gentle} Si algo duele, para y consulta a un profesional.`
          : `Today's workout has easier versions of some exercises; they're below. ${gentle} If something hurts, stop and check with a professional.`
        : es
          ? `Hoy no tienes un entreno con alternativas más fáciles. ${gentle} Si algo duele, para y consulta a un profesional.`
          : `There's no workout with easier alternatives today. ${gentle} If something hurts, stop and check with a professional.`,
    };
  }

  const ingId = findIngredient(text);
  const ing = ingId ? INGREDIENTS.find((i) => i.id === ingId) : undefined;
  if (ing) {
    const res = (await runTool("search_recipes", { ingredient_id: ing.id }, ctx)) as { total_matches: number; recipes: { recipe_id: string; title: string; minutes: number }[] };
    const top = res.recipes.slice(0, 3);
    if (!top.length) return { text: es ? `No encuentro recetas con ${ing.es} que encajen con tus filtros.` : `I couldn't find recipes with ${ing.en} that fit your filters.` };
    await runTool("show_cards", { recipe_ids: top.map((r) => r.recipe_id) }, ctx);
    await runTool("propose_favorite", { recipe_id: top[0].recipe_id }, ctx);
    return {
      text: es
        ? `Hay ${res.total_matches} recetas con ${ing.es} que encajan contigo. Te dejo tres; la primera es «${top[0].title}» (${top[0].minutes} min). ¿La guardo en favoritas?`
        : `There are ${res.total_matches} recipes with ${ing.en} that fit you. Here are three; the first is “${top[0].title}” (${top[0].minutes} min). Want to save it to favourites?`,
    };
  }

  if (/quick|faster|quicker|tonight|dinner|lunch|rapid|noche|cena|comida|cambi|swap|otra|another/.test(t)) {
    const plan = (await runTool("get_plan", {}, ctx)) as Plan;
    const wanted = /lunch|comida/.test(t) ? "lunch" : /breakfast|desayuno/.test(t) ? "breakfast" : "dinner";
    const item = plan.meals.find((m) => m.meal === wanted && m.status === "planned") ?? plan.meals.find((m) => m.status === "planned");
    if (!item) return { text: es ? "Hoy ya no te quedan comidas pendientes. ¡Bien hecho!" : "You have no meals left to cook today. Nice work!" };
    const cur = cat.recipes.get(item.recipe_id);
    const res = (await runTool("search_recipes", { meal: item.meal, max_minutes: Math.max(15, Math.min(25, (cur?.totalMin ?? 30) - 5)) }, ctx)) as { recipes: { recipe_id: string; title: string; minutes: number }[] };
    const alt = res.recipes.find((r) => r.recipe_id !== item.recipe_id);
    if (!alt) return { text: es ? "No encuentro una opción más rápida que encaje con tus filtros." : "I couldn't find a quicker option that fits your filters." };
    await runTool("propose_swap", { plan_item_id: item.plan_item_id, recipe_id: alt.recipe_id }, ctx);
    return {
      text: es
        ? `En lugar de «${item.title}», prueba «${alt.title}»: ${alt.minutes} min. Pulsa Aplicar si quieres cambiarlo; puedes deshacerlo después.`
        : `Instead of “${item.title}”, try “${alt.title}”: ${alt.minutes} min. Tap Apply to swap it; you can undo it afterwards.`,
    };
  }

  return {
    text: es
      ? "Puedo buscar recetas del catálogo, proponerte cambios en tu plan, sugerir alternativas más fáciles para tus entrenos o explicarte cómo funciona la app."
      : "I can search the recipe catalog, propose changes to your plan, suggest easier alternatives for your workouts or explain how the app works.",
  };
}

// ── Proposals: applied with the app's own mutations; idempotent; undoable ───
export interface ProposalView {
  id: string;
  kind: "swap" | "favorite";
  status: "pending" | "applied" | "undone" | "expired";
  payload: { itemId?: string; recipeId: string; slot?: string; day?: number };
}

export async function getProposals(sid: string, ids: string[]): Promise<Map<string, ProposalView>> {
  const valid = ids.filter((i) => /^[0-9a-f-]{36}$/i.test(i));
  if (!valid.length) return new Map();
  const rows = await asSubscriber(sid, (q) => q.query<ProposalView>("select id, kind, status, payload from assistant_proposals where subscriber_id = $1 and id = any($2::uuid[])", [sid, valid]));
  return new Map(rows.map((r) => [r.id, r]));
}

export async function applyProposal(sid: string, id: string): Promise<"applied" | "already"> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new UserError("not_found");
  // Claim it atomically: a double tap or a retried request cannot apply it twice.
  const [p] = await asSubscriber(sid, (q) =>
    q.query<ProposalView>("update assistant_proposals set status = 'applied', applied_at = now() where id = $1 and subscriber_id = $2 and status = 'pending' returning id, kind, status, payload", [id, sid]),
  );
  if (!p) {
    const [cur] = await asSubscriber(sid, (q) => q.query<{ status: string }>("select status from assistant_proposals where id = $1 and subscriber_id = $2", [id, sid]));
    if (!cur) throw new UserError("not_found");
    if (cur.status === "applied") return "already";
    throw new UserError("invalid");
  }
  try {
    if (p.kind === "swap" && p.payload.itemId) await swapItem(sid, p.payload.itemId, p.payload.recipeId);
    else if (p.kind === "favorite") await setFavorite(sid, p.payload.recipeId, true);
    else throw new UserError("invalid");
  } catch (e) {
    await asSubscriber(sid, (q) => q.query("update assistant_proposals set status = $3, applied_at = null where id = $1 and subscriber_id = $2", [id, sid, e instanceof UserError ? "expired" : "pending"]));
    throw e;
  }
  await trackEvent(sid, "assistant_proposal_applied", { kind: p.kind });
  return "applied";
}

export async function undoProposal(sid: string, id: string): Promise<void> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new UserError("not_found");
  const [p] = await asSubscriber(sid, (q) => q.query<ProposalView>("update assistant_proposals set status = 'undone' where id = $1 and subscriber_id = $2 and status = 'applied' returning id, kind, status, payload", [id, sid]));
  if (!p) return; // nothing to undo (idempotent)
  if (p.kind === "swap" && p.payload.itemId) await undoSwap(sid, p.payload.itemId);
  if (p.kind === "favorite") await setFavorite(sid, p.payload.recipeId, false);
}

export async function listMessages(sid: string) {
  return asSubscriber(sid, (q) => q.query<{ id: string; role: "user" | "assistant"; content: AssistantContent; created_at: Date }>("select id, role, content, created_at from assistant_messages where subscriber_id = $1 order by created_at asc limit 60", [sid]));
}

/** Deletes the chat (messages and proposals). Usage counters are numbers only and are kept for limits. */
export async function clearHistory(sid: string) {
  await asSubscriber(sid, async (q) => {
    await q.query("delete from assistant_messages where subscriber_id = $1", [sid]);
    await q.query("delete from assistant_proposals where subscriber_id = $1", [sid]);
  });
}
