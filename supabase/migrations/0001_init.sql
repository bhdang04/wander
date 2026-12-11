-- Wander: schema + row-level security. Run once in Supabase > SQL Editor.

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  city text not null check (char_length(city) between 1 and 200),
  country text,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  start_date date not null,
  end_date date not null,
  season text not null check (season in ('Winter', 'Spring', 'Summer', 'Fall')),
  year int not null,
  title text not null check (char_length(title) between 1 and 200),
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);
create index trips_user_id_idx on public.trips (user_id);

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  trip_id uuid not null references public.trips (id) on delete cascade,
  type text not null check (type in ('food', 'drink', 'dessert', 'bar', 'activity', 'stay', 'note')),
  name text not null check (char_length(name) between 1 and 200),
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  status text not null default 'been' check (status in ('been', 'want')),
  rating smallint check (rating between 1 and 5),
  note text,
  price text,
  url text check (url ~* '^https?://'), -- blocks javascript: links
  description text,
  created_at timestamptz not null default now(),
  check (rating is null or status = 'been')
);
create index entries_user_id_idx on public.entries (user_id);
create index entries_trip_id_idx on public.entries (trip_id);

-- Logged-out visitors get nothing; logged-in users get only what the policies allow.
revoke all on public.trips, public.entries from anon;
grant select, insert, update, delete on public.trips, public.entries to authenticated;

alter table public.trips enable row level security;
alter table public.entries enable row level security;

create policy trips_select on public.trips for select to authenticated
  using (user_id = (select auth.uid()));
create policy trips_insert on public.trips for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy trips_update on public.trips for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy trips_delete on public.trips for delete to authenticated
  using (user_id = (select auth.uid()));

-- Entries must also point at one of your own trips, so nobody can attach rows to a trip they guessed the id of.
create policy entries_select on public.entries for select to authenticated
  using (user_id = (select auth.uid()));
create policy entries_insert on public.entries for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.trips t where t.id = trip_id and t.user_id = (select auth.uid()))
  );
create policy entries_update on public.entries for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.trips t where t.id = trip_id and t.user_id = (select auth.uid()))
  );
create policy entries_delete on public.entries for delete to authenticated
  using (user_id = (select auth.uid()));
