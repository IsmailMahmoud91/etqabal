-- Etqabal schema (PostgreSQL / Supabase). Mirrors the JSON data model used by the static site,
-- and adds the tables the static site cannot have: reviews, questions, correction reports, school accounts.
create extension if not exists postgis;

create table countries (code text primary key, name_ar text not null, name_en text not null);
create table cities (id bigint generated always as identity primary key, country_code text not null references countries(code), slug text unique not null, name_ar text not null, name_en text not null);
create table areas (id bigint generated always as identity primary key, city_id bigint not null references cities(id), slug text unique not null, name_ar text not null, name_en text not null, wave int not null default 1, bounds geometry(MultiPolygon, 4326));

create type place_kind as enum ('school', 'nursery', 'higher');
create type school_type as enum ('gov', 'exp', 'private', 'lang', 'intl', 'azhar');
create type fact_status as enum ('reviewed', 'auto', 'stale');

create table schools (
  id bigint generated always as identity primary key,
  external_id text unique not null,            -- osm-n123 / cur-slug, keeps imports idempotent
  slug text unique not null,
  name_ar text, name_en text,
  kind place_kind not null,
  type school_type, type_auto boolean not null default false,
  gender text check (gender in ('boys', 'girls', 'mixed')),
  curricula text[] not null default '{}',
  stages text[] not null default '{}',
  grade_from text, grade_to text,
  area_id bigint not null references areas(id),
  address text, location geography(Point, 4326),
  phones text[] not null default '{}', email text, website text, social_links jsonb not null default '{}',
  about text, features text[] not null default '{}',
  admission_status text check (admission_status in ('open', 'closed')), admission_url text, admission_note text, admission_opens date, admission_steps jsonb,
  payment_terms text,
  status fact_status not null default 'auto', checked_at date not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (name_ar is not null or name_en is not null)
);
create index schools_area_kind on schools (area_id, kind, type);
create index schools_location on schools using gist (location);

-- One row per grade a campus really offers, with admission age and whether it takes transfers.
create table campus_grades (id bigint generated always as identity primary key, school_id bigint not null references schools(id) on delete cascade, grade text not null, age_from numeric(3,1), age_to numeric(3,1), transfer_status text check (transfer_status in ('open', 'waitlist', 'closed')), unique (school_id, grade));

-- Every fee must carry its source and school year; the site refuses fees without both.
create table fees (id bigint generated always as identity primary key, school_id bigint not null references schools(id) on delete cascade, grade text not null, amount numeric(12,2) not null check (amount > 0), currency text not null default 'EGP', school_year text not null, note text, source_url text not null, status fact_status not null default 'auto', checked_at date not null);

create table sources (id bigint generated always as identity primary key, school_id bigint not null references schools(id) on delete cascade, name text not null, url text not null, license text, checked_at date not null);

-- Crawl bookkeeping for the automatic verification jobs.
create table crawl_runs (id bigint generated always as identity primary key, source text not null, started_at timestamptz not null default now(), finished_at timestamptz, records_seen int, records_changed int, error text);
create table fact_changes (id bigint generated always as identity primary key, school_id bigint not null references schools(id) on delete cascade, field text not null, old_value text, new_value text, source_url text, crawl_run_id bigint references crawl_runs(id), needs_review boolean not null default true, created_at timestamptz not null default now());

-- User content.
create table reviews (id bigint generated always as identity primary key, school_id bigint not null references schools(id) on delete cascade, user_id uuid not null references auth.users(id), rating int not null check (rating between 1 and 5), body text, relation text check (relation in ('parent', 'student', 'graduate', 'staff')), school_year text, approved boolean not null default false, created_at timestamptz not null default now(), unique (school_id, user_id));
create table questions (id bigint generated always as identity primary key, school_id bigint not null references schools(id) on delete cascade, user_id uuid not null references auth.users(id), body text not null, approved boolean not null default false, created_at timestamptz not null default now());
create table answers (id bigint generated always as identity primary key, question_id bigint not null references questions(id) on delete cascade, user_id uuid not null references auth.users(id), body text not null, from_school boolean not null default false, created_at timestamptz not null default now());
create table correction_reports (id bigint generated always as identity primary key, school_id bigint references schools(id) on delete set null, field text, message text not null, source_url text, contact text, resolved boolean not null default false, created_at timestamptz not null default now());
-- School accounts (later phase): a verified school user can reply and edit its own page.
create table school_members (school_id bigint not null references schools(id) on delete cascade, user_id uuid not null references auth.users(id), role text not null default 'editor', verified boolean not null default false, primary key (school_id, user_id));

-- Row level security: everyone reads published data; signed-in users write only their own content.
alter table schools enable row level security; alter table fees enable row level security; alter table sources enable row level security; alter table campus_grades enable row level security;
alter table areas enable row level security; alter table cities enable row level security; alter table countries enable row level security;
alter table reviews enable row level security; alter table questions enable row level security; alter table answers enable row level security; alter table correction_reports enable row level security;
alter table school_members enable row level security; alter table crawl_runs enable row level security; alter table fact_changes enable row level security;
create policy read_all on schools for select using (true); create policy read_all on fees for select using (true); create policy read_all on sources for select using (true); create policy read_all on campus_grades for select using (true);
create policy read_all on areas for select using (true); create policy read_all on cities for select using (true); create policy read_all on countries for select using (true);
create policy read_approved on reviews for select using (approved or auth.uid() = user_id);
create policy write_own on reviews for insert with check (auth.uid() = user_id);
create policy edit_own on reviews for update using (auth.uid() = user_id) with check (auth.uid() = user_id and approved = false);
create policy read_approved on questions for select using (approved or auth.uid() = user_id);
create policy write_own on questions for insert with check (auth.uid() = user_id);
create policy read_all on answers for select using (true);
create policy write_own on answers for insert with check (auth.uid() = user_id and from_school = false);
create policy anyone_reports on correction_reports for insert with check (true);
