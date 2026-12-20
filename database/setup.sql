-- Bootstrap a new OLA project only. This file is not a migration.
begin;
create table public.ola_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 name text not null check (char_length(btrim(name)) between 1 and 24),
 goal smallint not null check (goal between 1 and 7),
 gear boolean not null,
 sound boolean not null default false,
 studio jsonb not null default '{}'::jsonb check (jsonb_typeof(studio)='object' and octet_length(studio::text)<=32768)
);
create table public.ola_workouts (
 user_id uuid not null references auth.users(id) on delete cascade,
 id uuid not null,
 move smallint not null constraint ola_workouts_valid_move check (move between 0 and 54),
 kg numeric not null constraint ola_workouts_valid_load check (case when move in (2,3,5,6,7,16,18,25,31,33,37) then kg>0 and kg<=500 else kg=0 end),
 focus text check (char_length(focus) between 1 and 32),
 sets integer[] not null check (array_ndims(sets)=1 and cardinality(sets) between 1 and 50 and array_position(sets,null) is null and 0 < all(sets) and 86400 >= all(sets)),
 date bigint not null check (date > 0),
 created_at timestamptz not null default now(),
 primary key(user_id,id)
);
create index ola_log_by_date on public.ola_workouts(user_id,date desc,id);
alter table public.ola_profiles enable row level security;
alter table public.ola_workouts enable row level security;
revoke all on public.ola_profiles, public.ola_workouts from public, anon, authenticated;
grant select,insert,update,delete on public.ola_profiles,public.ola_workouts to authenticated;
create policy "Manage own profile" on public.ola_profiles for all to authenticated
 using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create policy "Manage own workouts" on public.ola_workouts for all to authenticated
 using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
commit;
