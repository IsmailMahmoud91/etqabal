-- External aggregate ratings (for example the average on a listing site). These are NOT our own reviews:
-- one row per school and source, holding only the average, how many people rated, the page it was read from and when.
-- No review texts are stored here. Our own user reviews stay in the reviews table (0001).
create table external_ratings (
  id bigint generated always as identity primary key,
  school_id bigint not null references schools(id) on delete cascade,
  source text not null,                               -- e.g. 'EasySchools'
  value numeric(2,1) not null check (value between 1 and 5),
  count int not null check (count >= 5),              -- fewer than 5 raters is not shown
  url text not null check (url ~ '^https?://'),       -- the page the rating was read from
  checked_at date not null,
  unique (school_id, source)
);
create index external_ratings_school on external_ratings (school_id);

alter table external_ratings enable row level security;
create policy read_all on external_ratings for select using (true);
