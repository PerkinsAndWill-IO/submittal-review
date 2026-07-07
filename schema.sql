-- AI Submittal Review — Postgres schema (Vercel Postgres / Neon)
-- Run once: `npm run migrate`  (or paste into the Vercel Postgres query console)

create extension if not exists "pgcrypto";

create table if not exists projects (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  created_by  uuid,
  created_at  timestamptz not null default now()
);

create table if not exists users (
  id            uuid primary key default gen_random_uuid(),
  email         text unique not null,
  password_hash text not null,
  role          text not null default 'user' check (role in ('admin','user')),
  project_id    uuid references projects(id) on delete set null,
  created_at    timestamptz not null default now()
);

-- One table per data store. Each row is one record; `data` is the exact JSON the
-- SPA builds today (sections / findings / checklist items / extraction pages, …),
-- `blob_url` points at Vercel Blob for large binaries (submittal PDFs) when used.
do $$
declare s text;
begin
  foreach s in array array['specs','reviews','extractions','checklists'] loop
    execute format($f$
      create table if not exists %I (
        id          uuid primary key default gen_random_uuid(),
        project_id  uuid not null references projects(id) on delete cascade,
        created_by  uuid,
        data        jsonb not null default '{}'::jsonb,
        blob_url    text,
        created_at  timestamptz not null default now()
      );
      create index if not exists %I on %I (project_id, created_at desc);
    $f$, s, s || '_project_created_idx', s);
  end loop;
end $$;
