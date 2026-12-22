-- Fresh Neon Postgres schema for JobFit Scorecard.
-- Execute this file once in the Neon SQL Editor after creating a project.

create table if not exists profiles (
  id text primary key,
  full_name text,
  email text,
  resume text,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

create table if not exists stories (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  title text not null,
  company text,
  competencies text[],
  story_text text,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

create table if not exists jobs (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  company_name text not null,
  role_title text not null,
  location text,
  job_url text,
  raw_description text,
  status text default 'bookmarked' check (status in (
    'bookmarked', 'outreach_sent', 'applied', 'interviewing', 'offer', 'rejected', 'withdrawn', 'archived')),
  application_date date,
  contact_person text,
  salary_range text,
  recruiter_initiated boolean not null default false,
  next_action text,
  next_action_date date,
  source text,
  referral_name text,
  notes text,
  closed_reason text,
  work_mode text check (work_mode in ('remote', 'hybrid', 'onsite')),
  tailored_resume text,
  match_score int,
  evaluation_summary jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

create table if not exists evaluations (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs (id) on delete cascade,
  user_id text not null,
  match_score int not null,
  evaluation_summary jsonb not null,
  resume_snapshot text,
  created_at timestamptz not null default now()
);

create table if not exists interactions (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs (id) on delete cascade,
  user_id text not null,
  kind text not null check (kind in (
    'outreach', 'recruiter_screen', 'hiring_manager', 'technical', 'panel',
    'take_home', 'onsite', 'offer_call', 'email', 'other')),
  occurred_at timestamptz,
  interviewer_names text[],
  outcome text check (outcome in ('scheduled', 'completed', 'cancelled')),
  notes text,
  story_ids uuid[],
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

create index if not exists jobs_user_id_idx on jobs (user_id);
create index if not exists stories_user_id_idx on stories (user_id);
create index if not exists evaluations_job_id_idx on evaluations (job_id);
create index if not exists evaluations_user_id_idx on evaluations (user_id);
create index if not exists interactions_job_id_idx on interactions (job_id);
create index if not exists interactions_user_id_idx on interactions (user_id);

-- Enforce the five-evaluation demo limit even when concurrent requests race.
create or replace function enforce_evaluation_limit()
returns trigger language plpgsql as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('evaluations:' || new.user_id, 0));
  if (select count(*) from evaluations where user_id = new.user_id) >= 5 then
    raise exception 'evaluation limit reached'
      using errcode = 'EVLIM', hint = 'Each user can run at most 5 evaluations.';
  end if;
  return new;
end;
$$;

drop trigger if exists evaluations_enforce_limit on evaluations;
create trigger evaluations_enforce_limit before insert on evaluations
for each row execute function enforce_evaluation_limit();
