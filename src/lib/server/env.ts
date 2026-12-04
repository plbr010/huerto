/**
 * Server-side configuration. Nothing here is exposed to the browser: none of these names
 * start with NEXT_PUBLIC_, and this module is only imported by server code.
 */
function str(name: string, fallback = ""): string {
  const v = process.env[name];
  return v === undefined || v === "" ? fallback : v;
}

export const env = {
  get nodeEnv() {
    return str("NODE_ENV", "development");
  },
  /** postgres://… for Supabase/Postgres, memory:// for tests, empty for a local PGlite folder. */
  get databaseUrl() {
    return str("DATABASE_URL");
  },
  get pgliteDir() {
    return str("PGLITE_DIR", ".data/pglite");
  },
  /** Shared secret with the funnel partner for HMAC-signed requests. */
  get funnelSecret() {
    // The demo signs its own simulated events; outside demo mode a real secret is mandatory.
    return str("FUNNEL_SIGNING_SECRET", env.demoEnabled ? "demo-only-signing-secret" : "");
  },
  /** Secret used to pseudonymise analytics ids. Falls back to a derived value in dev only. */
  get analyticsSalt() {
    return str("ANALYTICS_SALT", env.nodeEnv === "production" ? "" : "dev-analytics-salt");
  },
  get appUrl() {
    return str("APP_URL", "http://localhost:3000");
  },
  get subscriptionManageUrl() {
    return str("SUBSCRIPTION_MANAGE_URL");
  },
  /** Demo mode never runs in production, whatever the flag says. */
  get demoEnabled() {
    return str("DEMO_MODE") === "true" && env.nodeEnv !== "production";
  },
  get anthropicApiKey() {
    return str("ANTHROPIC_API_KEY");
  },
  get anthropicModel() {
    return str("ANTHROPIC_MODEL", "claude-haiku-5-5");
  },
  /** Force the assistant's simulated mode (no API calls), e.g. for demos and tests. */
  get assistantMock() {
    return str("ASSISTANT_MOCK") === "true" || !env.anthropicApiKey;
  },
  get assistantDailyRequests() {
    return Number(str("ASSISTANT_DAILY_REQUESTS", "30"));
  },
  get assistantMonthlyBudgetUsd() {
    return Number(str("ASSISTANT_MONTHLY_BUDGET_USD", "0.50"));
  },
};
