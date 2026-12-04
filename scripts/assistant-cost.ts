/**
 * Assistant cost measurement / estimate, in English and Spanish.
 *
 *   npx tsx scripts/assistant-cost.ts           → ESTIMATE (no API calls). Replays the real
 *       scenarios through the real tools (simulated answers) and sizes every request the server
 *       would send: system prompt + tool definitions + trimmed history + tool calls and results.
 *   npx tsx scripts/assistant-cost.ts --live    → MEASURED. Needs ANTHROPIC_API_KEY. Sends the same
 *       scenarios to the configured model and reads the token usage the API reports.
 *
 * Runs against a throwaway in-memory database with fictional subscribers. Prints Markdown.
 */
process.env.DATABASE_URL ||= "memory://";
process.env.ANALYTICS_SALT ||= "cost-script";
process.env.FUNNEL_SIGNING_SECRET ||= "cost-script";
const live = process.argv.includes("--live");
if (!live) process.env.ASSISTANT_MOCK = "true";
const configuredCap = Number(process.env.ASSISTANT_MONTHLY_BUDGET_USD || "0.50");
process.env.ASSISTANT_DAILY_REQUESTS = "1000";
process.env.ASSISTANT_MONTHLY_BUDGET_USD = "1000";

type Lang = "en" | "es";
const SCENARIOS: Record<Lang, string[][]> = {
  en: [["Something quicker for dinner tonight?"], ["What can I cook with chickpeas?"], ["Is today's workout OK for sore knees?"], ["What's for lunch today?", "Can you swap it for something quicker?"]],
  es: [["¿Algo más rápido para cenar hoy?"], ["¿Qué puedo cocinar con garbanzos?"], ["¿El entreno de hoy va bien si me molestan las rodillas?"], ["¿Qué tengo hoy de comida?", "¿Me la cambias por algo más rápido?"]],
};

// Estimation constants (only used without --live). Claude Haiku 5.5's tokenizer counts text
// as ~30% more tokens than older Claude tokenizers; these ratios are deliberately conservative.
const CHARS_PER_TOKEN = { en: 3.0, es: 2.6, json: 2.4 };
const TOOL_USE_OVERHEAD = 350; // tokens the API adds for tool use
const TOOL_CALL_OUTPUT = 40; // tokens for one tool_use block besides its JSON input
const FINAL_TEXT_MIN_CHARS = 450; // a real reply is usually longer than the simulated one

async function main() {
  const { asService } = await import("../src/lib/server/db");
  const { processEvent } = await import("../src/lib/server/integration");
  const { ensureWeek } = await import("../src/lib/server/app");
  const asst = await import("../src/lib/server/assistant");
  const { TOOLS } = await import("../src/lib/server/assistant/tools");
  const { env } = await import("../src/lib/server/env");

  let n = 0;
  async function subscriber(lang: Lang) {
    const ext = `cost-${lang}-${n++}-${Date.now()}`;
    const iso = (ms: number) => new Date(Date.now() + ms).toISOString();
    const ev = (type: string, data: object, ms: number) => ({ event_id: `cost_${ext}_${type}`, type, occurred_at: iso(ms), subscriber: { external_id: ext }, data }) as never;
    const r = await asService((q) => processEvent(q, ev("access.granted", { current_period_end: iso(30 * 86_400_000) }, -60_000)));
    await asService((q) => processEvent(q, ev("quiz.completed", { quiz: { locale: lang === "es" ? "es-ES" : "en-US", diet: "vegetarian", allergens: ["peanuts"] } }, -30_000)));
    await ensureWeek(r.subscriberId, new Date());
    return r.subscriberId;
  }

  const tok = (s: string, kind: Lang | "json") => Math.ceil(s.length / CHARS_PER_TOKEN[kind]);
  const baseTokens = (lang: Lang) => tok(asst.SYSTEM_PROMPT, "en") + 30 + tok(JSON.stringify(TOOLS), "json") + TOOL_USE_OVERHEAD + (lang ? 0 : 0);

  const rows: { lang: Lang; scenario: string; turns: number; rounds: number; input: number; output: number; usd: number }[] = [];
  for (const lang of ["en", "es"] as Lang[]) {
    for (const turns of SCENARIOS[lang]) {
      const sid = await subscriber(lang);
      let input = 0;
      let output = 0;
      let rounds = 0;
      let historyChars = 0;
      for (const text of turns) {
        if (live) {
          const before = await asService((q) => q.query<{ i: string; o: string }>("select coalesce(sum(input_tokens),0)::text i, coalesce(sum(output_tokens),0)::text o from assistant_usage where subscriber_id = $1", [sid]));
          await asst.sendMessage(sid, text, lang, new Date());
          const after = await asService((q) => q.query<{ i: string; o: string }>("select coalesce(sum(input_tokens),0)::text i, coalesce(sum(output_tokens),0)::text o from assistant_usage where subscriber_id = $1", [sid]));
          input += Number(after[0].i) - Number(before[0].i);
          output += Number(after[0].o) - Number(before[0].o);
          continue;
        }
        const calls: { inChars: number; outChars: number }[] = [];
        const ctx = { sid, lang, now: new Date(), cards: [], proposals: [] as string[], trace: (_n: string, i: unknown, o: unknown) => calls.push({ inChars: JSON.stringify(i).length, outChars: JSON.stringify(o).length }) };
        const reply = await asst.simulate(text, ctx);
        // One request per tool call (sequential, the conservative case) plus the final answer.
        let ctxTokens = baseTokens(lang) + tok(" ".repeat(historyChars), lang) + tok(text, lang);
        for (const c of calls) {
          input += ctxTokens;
          rounds++;
          const callOut = TOOL_CALL_OUTPUT + Math.ceil(c.inChars / CHARS_PER_TOKEN.json);
          output += callOut;
          ctxTokens += callOut + 15 + Math.ceil(Math.min(c.outChars, 6000) / CHARS_PER_TOKEN.json);
        }
        input += ctxTokens;
        rounds++;
        const finalChars = Math.max(reply.text.length, FINAL_TEXT_MIN_CHARS);
        output += tok(" ".repeat(finalChars), lang);
        historyChars += text.length + finalChars;
      }
      const usd = asst.costMicroUsd({ input, output }) / 1e6;
      rows.push({ lang, scenario: turns.join(" → "), turns: turns.length, rounds, input, output, usd });
    }
  }

  const fmt = (x: number) => `$${x < 0.01 ? x.toFixed(5) : x.toFixed(4)}`;
  const out: string[] = [];
  out.push(`Mode: **${live ? `measured with ${env.anthropicModel}` : "estimate (no API calls)"}** · price ${env.anthropicModel}: $${asst.PRICE.input}/MTok input, $${asst.PRICE.output}/MTok output · ${new Date().toISOString().slice(0, 10)}`, "");
  out.push("| Lang | Conversation | Requests | Input tokens | Output tokens | Cost |", "|---|---|---:|---:|---:|---:|");
  for (const r of rows) out.push(`| ${r.lang} | ${r.scenario} | ${live ? "–" : r.rounds} | ${r.input.toLocaleString("en-US")} | ${r.output.toLocaleString("en-US")} | ${fmt(r.usd)} |`);
  const avg = (lang: Lang) => {
    const rs = rows.filter((r) => r.lang === lang);
    return rs.reduce((a, r) => a + r.usd, 0) / rs.length;
  };
  const per = { en: avg("en"), es: avg("es") };
  const blended = (per.en + per.es) / 2;
  out.push("", `Average cost per chat (one conversation above): **en ${fmt(per.en)}**, **es ${fmt(per.es)}**, blended ${fmt(blended)}.`, "");
  out.push("| Subscribers | 10 chats/month | 30 chats/month | 100 chats/month |", "|---:|---:|---:|---:|");
  for (const subs of [100, 1000]) out.push(`| ${subs.toLocaleString("en-US")} | ${[10, 30, 100].map((c) => `$${(blended * c * subs).toFixed(2)}`).join(" | ")} |`);
  out.push("", `Per subscriber per month: 10 chats ${fmt(blended * 10)}, 30 chats ${fmt(blended * 30)}, 100 chats ${fmt(blended * 100)} (monthly cap per subscriber: ${configuredCap.toFixed(2)}).`);
  console.log(out.join("\n"));
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
