-- Green Diet: initial schema.
-- Runs on Supabase Postgres and on local PGlite. Every subscriber-owned table has RLS keyed
-- on auth.uid(); the server switches to the `authenticated` role per transaction and sets
-- request.jwt.claims, so a bug in a query cannot read another subscriber's rows.
-- Service-only tables (events, tokens, sessions, entitlements writes) have RLS enabled with
-- no policy for `authenticated`, which means: denied.

-- ── Supabase compatibility shims (no-ops on Supabase) ───────────────────────
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
end $$;

create schema if not exists auth;

do $$ begin
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'auth' and p.proname = 'uid'
  ) then
    execute $f$
      create function auth.uid() returns uuid language sql stable as
      'select nullif(nullif(current_setting(''request.jwt.claims'', true), '''')::jsonb ->> ''sub'', '''')::uuid'
    $f$;
  end if;
end $$;

grant usage on schema auth to authenticated;
grant usage on schema public to authenticated;

-- ── Catalog (read-only for subscribers) ─────────────────────────────────────
create table if not exists recipes (
  id text primary key,
  status text not null check (status in ('published', 'draft')),
  version int not null,
  batch int not null,
  diet text not null,
  meal_types text[] not null,
  allergens text[] not null,
  optional_allergens text[] not null,
  ingredient_ids text[] not null,
  total_min int not null,
  data jsonb not null,
  content_hash text not null,
  imported_at timestamptz not null default now()
);
create index if not exists recipes_meal_types_idx on recipes using gin (meal_types);

create table if not exists exercises (
  id text primary key,
  status text not null check (status in ('published', 'draft')),
  version int not null,
  category text not null,
  level text not null,
  impact text not null,
  equipment text[] not null,
  data jsonb not null,
  content_hash text not null,
  imported_at timestamptz not null default now()
);

create table if not exists content_imports (
  id bigint generated always as identity primary key,
  kind text not null,
  inserted int not null,
  updated int not null,
  unchanged int not null,
  at timestamptz not null default now()
);

-- ── Subscribers and access (service-managed) ────────────────────────────────
create table if not exists subscribers (
  id uuid primary key,
  external_id text not null unique,          -- partner's stable identifier (opaque)
  created_at timestamptz not null default now()
);

create table if not exists entitlements (
  subscriber_id uuid primary key references subscribers(id) on delete cascade,
  status text not null check (status in ('pending', 'active', 'expired')),
  current_period_end timestamptz,
  last_event_at timestamptz not null,       -- occurred_at of the event that set this state
  updated_at timestamptz not null default now()
);

create table if not exists integration_events (
  event_id text primary key,
  type text not null,
  external_id text not null,
  occurred_at timestamptz not null,
  received_at timestamptz not null default now(),
  outcome text not null                      -- applied | stale | ignored
);

create table if not exists access_tokens (
  token_hash text primary key,
  subscriber_id uuid not null references subscribers(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz
);

create table if not exists sessions (
  token_hash text primary key,
  subscriber_id uuid not null references subscribers(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists sessions_subscriber_idx on sessions (subscriber_id);

-- ── Subscriber-owned data ───────────────────────────────────────────────────
create table if not exists profiles (
  subscriber_id uuid primary key references subscribers(id) on delete cascade,
  locale text not null default 'en-US' check (locale in ('en-US', 'es-ES')),
  units text not null default 'metric' check (units in ('metric', 'us')),
  diet text not null default 'vegetarian' check (diet in ('vegan', 'vegetarian', 'mostly_plant')),
  allergens text[] not null default '{}',
  excluded_ingredients text[] not null default '{}',
  meal_slots text[] not null default '{breakfast,lunch,dinner}',
  max_cook_min int not null default 30,
  household int not null default 2 check (household between 1 and 8),
  goals text[] not null default '{}',
  flavor_likes text[] not null default '{}',
  equipment text[] not null default '{none,mat}',
  fitness_level text not null default 'beginner' check (fitness_level in ('beginner', 'intermediate', 'advanced')),
  max_impact text not null default 'low' check (max_impact in ('none', 'low', 'moderate', 'high')),
  workouts_per_week int not null default 3 check (workouts_per_week between 0 and 7),
  workout_min int not null default 20,
  reminders jsonb not null default '{"enabled": false, "time": "18:00"}',
  dismissed_inferences text[] not null default '{}',
  source text not null default 'default',     -- default | quiz | user
  quiz_applied_at timestamptz,
  user_edited_at timestamptz,
  onboarded_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists plans (
  subscriber_id uuid not null references subscribers(id) on delete cascade,
  week_start date not null,
  seed int not null,
  generation int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (subscriber_id, week_start)
);

create table if not exists plan_items (
  id uuid primary key default gen_random_uuid(),
  subscriber_id uuid not null references subscribers(id) on delete cascade,
  week_start date not null,
  day int not null check (day between 0 and 6),
  slot text not null,
  recipe_id text not null references recipes(id),
  pinned boolean not null default false,
  status text not null default 'planned' check (status in ('planned', 'done', 'skipped')),
  reasons text[] not null default '{}',
  previous_recipe_id text,                    -- set by a swap, cleared by undo
  updated_at timestamptz not null default now(),
  unique (subscriber_id, week_start, day, slot)
);

create table if not exists plan_history (
  id bigint generated always as identity primary key,
  subscriber_id uuid not null references subscribers(id) on delete cascade,
  week_start date not null,
  day int not null,
  slot text not null,
  recipe_id text not null,
  status text not null,
  replaced_by text not null,                  -- swap | regenerate
  at timestamptz not null default now()
);

create table if not exists movement_items (
  id uuid primary key default gen_random_uuid(),
  subscriber_id uuid not null references subscribers(id) on delete cascade,
  week_start date not null,
  day int not null check (day between 0 and 6),
  session jsonb not null,
  status text not null default 'planned' check (status in ('planned', 'done', 'skipped')),
  updated_at timestamptz not null default now(),
  unique (subscriber_id, week_start, day)
);

create table if not exists signals (
  id uuid primary key default gen_random_uuid(),
  subscriber_id uuid not null references subscribers(id) on delete cascade,
  kind text not null check (kind in ('favorite', 'unfavorite', 'hide', 'unhide', 'swap_away', 'skip', 'complete', 'rating', 'repeat')),
  recipe_id text not null,
  value int,
  undone boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists signals_subscriber_idx on signals (subscriber_id, created_at desc);

create table if not exists favorites (
  subscriber_id uuid not null references subscribers(id) on delete cascade,
  recipe_id text not null references recipes(id),
  created_at timestamptz not null default now(),
  primary key (subscriber_id, recipe_id)
);

create table if not exists hidden_recipes (
  subscriber_id uuid not null references subscribers(id) on delete cascade,
  recipe_id text not null references recipes(id),
  created_at timestamptz not null default now(),
  primary key (subscriber_id, recipe_id)
);

create table if not exists ratings (
  subscriber_id uuid not null references subscribers(id) on delete cascade,
  recipe_id text not null references recipes(id),
  stars int not null check (stars between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (subscriber_id, recipe_id)
);

create table if not exists shopping_checks (
  subscriber_id uuid not null references subscribers(id) on delete cascade,
  week_start date not null,
  ingredient_id text not null,
  primary key (subscriber_id, week_start, ingredient_id)
);

create table if not exists checkins (
  subscriber_id uuid not null references subscribers(id) on delete cascade,
  day date not null,
  energy int check (energy between 1 and 5),
  mood int check (mood between 1 and 5),
  water_glasses int check (water_glasses between 0 and 20),
  weight_kg numeric(5, 1) check (weight_kg between 25 and 350),
  note text check (char_length(note) <= 500),
  primary key (subscriber_id, day)
);

create table if not exists weekly_reviews (
  subscriber_id uuid not null references subscribers(id) on delete cascade,
  week_start date not null,
  answers jsonb not null,
  applied jsonb not null default '[]',
  created_at timestamptz not null default now(),
  primary key (subscriber_id, week_start)
);

create table if not exists challenge_progress (
  subscriber_id uuid not null references subscribers(id) on delete cascade,
  challenge_id text not null,
  day int not null,
  done_at timestamptz not null default now(),
  primary key (subscriber_id, challenge_id, day)
);

create table if not exists assistant_messages (
  id uuid primary key default gen_random_uuid(),
  subscriber_id uuid not null references subscribers(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content jsonb not null,                     -- {text, cards[], proposals[], simulated}
  created_at timestamptz not null default now()
);
create index if not exists assistant_messages_idx on assistant_messages (subscriber_id, created_at);

create table if not exists assistant_proposals (
  id uuid primary key default gen_random_uuid(),
  subscriber_id uuid not null references subscribers(id) on delete cascade,
  kind text not null,
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'applied', 'undone', 'expired')),
  undo jsonb,
  created_at timestamptz not null default now(),
  applied_at timestamptz
);

-- Usage counters: numbers only, never message content.
create table if not exists assistant_usage (
  subscriber_id uuid not null references subscribers(id) on delete cascade,
  day date not null,
  requests int not null default 0,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  cost_microusd bigint not null default 0,
  simulated_requests int not null default 0,
  primary key (subscriber_id, day)
);

-- Product analytics: pseudonymous id, whitelisted props, no personal data.
create table if not exists analytics_events (
  id bigint generated always as identity primary key,
  anon_id text not null,
  name text not null,
  props jsonb not null default '{}',
  at timestamptz not null default now()
);

-- ── Row level security ──────────────────────────────────────────────────────
alter table recipes enable row level security;
alter table exercises enable row level security;
alter table content_imports enable row level security;
alter table subscribers enable row level security;
alter table entitlements enable row level security;
alter table integration_events enable row level security;
alter table access_tokens enable row level security;
alter table sessions enable row level security;
alter table analytics_events enable row level security;

drop policy if exists recipes_read on recipes;
create policy recipes_read on recipes for select to authenticated using (status = 'published');
drop policy if exists exercises_read on exercises;
create policy exercises_read on exercises for select to authenticated using (status = 'published');
drop policy if exists entitlements_read_own on entitlements;
create policy entitlements_read_own on entitlements for select to authenticated using (subscriber_id = auth.uid());
drop policy if exists subscribers_read_own on subscribers;
create policy subscribers_read_own on subscribers for select to authenticated using (id = auth.uid());

grant select on recipes, exercises, entitlements, subscribers to authenticated;

do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'plans', 'plan_items', 'plan_history', 'movement_items', 'signals', 'favorites',
    'hidden_recipes', 'ratings', 'shopping_checks', 'checkins', 'weekly_reviews', 'challenge_progress',
    'assistant_messages', 'assistant_proposals'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists %I on %I', t || '_own', t);
    execute format(
      'create policy %I on %I for all to authenticated using (subscriber_id = auth.uid()) with check (subscriber_id = auth.uid())',
      t || '_own', t
    );
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;
end $$;

-- Usage counters are written by the server only; subscribers may read their own.
alter table assistant_usage enable row level security;
drop policy if exists assistant_usage_read_own on assistant_usage;
create policy assistant_usage_read_own on assistant_usage for select to authenticated using (subscriber_id = auth.uid());
grant select on assistant_usage to authenticated;

grant usage on all sequences in schema public to authenticated;
