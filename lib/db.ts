import postgres from 'postgres';

type Sql = ReturnType<typeof postgres>;
const g = globalThis as unknown as { __goatSql?: Sql; __goatSchema?: Promise<void> };

// Vercel storage integrations sometimes add a prefix (e.g. STORAGE_DATABASE_URL, NEON_POSTGRES_URL).
// Prefer the standard names, then any pooled Postgres URL, then any Postgres URL.
export function databaseUrl(): string | undefined {
  const env = process.env;
  const direct = env.DATABASE_URL || env.POSTGRES_URL;
  if (direct) return direct;
  const keys = Object.keys(env).filter((k) => /^[A-Z0-9_]*(DATABASE_URL|POSTGRES_URL)$/.test(k) && /^postgres(ql)?:\/\//.test(env[k] || ''));
  const pick = keys.find((k) => !/UNPOOLED|NON_POOLING/.test(k)) || keys[0];
  return pick ? env[pick] : undefined;
}

export function databaseVar(): string | null {
  const env = process.env;
  if (env.DATABASE_URL) return 'DATABASE_URL';
  if (env.POSTGRES_URL) return 'POSTGRES_URL';
  const url = databaseUrl();
  return url ? Object.keys(env).find((k) => env[k] === url) || null : null;
}

export function dbConfigured() {
  return Boolean(databaseUrl());
}

export function sql(): Sql {
  if (!g.__goatSql) {
    const url = databaseUrl();
    if (!url) throw new Error('DATABASE_NOT_CONFIGURED');
    const local = /localhost|127\.0\.0\.1/.test(url);
    g.__goatSql = postgres(url, {
      max: local ? 1 : 3,
      idle_timeout: 20,
      connect_timeout: 10,
      prepare: false,
      ssl: local ? false : 'require',
      onnotice: () => {},
    });
  }
  return g.__goatSql;
}

const SCHEMA = [
  `create table if not exists participants (
    id text primary key,
    token_hash text not null,
    study_id text not null,
    arm text not null,
    product_order jsonb not null,
    consent_version text not null,
    concern text,
    familiarity text,
    status text not null default 'started',
    is_demo boolean not null default false,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists events (
    id bigserial primary key,
    session_id text,
    study_id text not null,
    arm text,
    type text not null,
    product_id text,
    is_demo boolean not null default false,
    created_at timestamptz not null default now()
  )`,
  `create unique index if not exists events_one_shelf_view on events (session_id, type) where type in ('shelf_view')`,
  `create table if not exists responses (
    session_id text primary key references participants(id) on delete cascade,
    study_id text not null,
    arm text not null,
    choice text not null,
    chose_goat boolean not null,
    choice_reasons text[] not null default '{}',
    goat_barriers text[] not null default '{}',
    value_rating int,
    clarity_answer text,
    clarity_correct boolean,
    open_feedback text,
    time_to_choice_ms int,
    is_demo boolean not null default false,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists decode_logs (
    id text primary key,
    product_slug text not null,
    source text not null,
    question text,
    entry_id text,
    kind text not null,
    helpful boolean,
    is_demo boolean not null default false,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists study_state (
    study_id text primary key,
    status text not null default 'active',
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists next_tests (
    study_id text not null,
    key text not null,
    status text not null,
    owner text,
    note text,
    updated_at timestamptz not null default now(),
    primary key (study_id, key)
  )`,
  `create table if not exists demo_seed (study_id text primary key, seeded_at timestamptz not null default now())`,
  `alter table responses add column if not exists pack_factors text[] not null default '{}'`,
  `alter table responses add column if not exists fallback_choice text`,
  `create index if not exists events_study on events (study_id, is_demo)`,
  `create index if not exists responses_study on responses (study_id, is_demo)`,
];

export async function ensureSchema() {
  if (!g.__goatSchema) {
    g.__goatSchema = (async () => {
      const db = sql();
      for (const stmt of SCHEMA) await db.unsafe(stmt);
    })().catch((e) => {
      g.__goatSchema = undefined;
      throw e;
    });
  }
  return g.__goatSchema;
}

export async function db() {
  await ensureSchema();
  return sql();
}
