-- =====================================================================
-- Sentree: login roles + admin-only alert thresholds
-- Run this once in Supabase → SQL Editor (project pesemwzwmsrziamjnbyb).
-- Safe to re-run.
-- =====================================================================

-- 1. Profiles: one row per auth user, holding their role ------------------
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text,
  email      text,
  role       text not null default 'Viewer'
             check (role in ('Administrator', 'Field Technician', 'Viewer')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Create a profile automatically whenever a user is added in Supabase Auth.
-- New users are always "Viewer"; an admin promotes them afterwards.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for users that already exist.
insert into public.profiles (id, email)
select id, email from auth.users
on conflict (id) do nothing;

-- Helper used by the policies below. SECURITY DEFINER so it can read
-- profiles without tripping over the profiles policies themselves.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'Administrator'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Profiles policies: everyone can read their own row; admins can read and
-- change everyone's. Non-admins have NO update policy, so they cannot
-- promote themselves.
drop policy if exists "profiles: read own"        on public.profiles;
drop policy if exists "profiles: admin read all"  on public.profiles;
drop policy if exists "profiles: admin update"    on public.profiles;

create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

create policy "profiles: admin read all" on public.profiles
  for select to authenticated using (public.is_admin());

create policy "profiles: admin update" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- 2. Alert thresholds: a single settings row, admins only -----------------
create table if not exists public.alert_thresholds (
  id            smallint primary key default 1 check (id = 1),
  soil_low      numeric not null default 10,
  soil_normal   numeric not null default 30,
  soil_high     numeric not null default 40,
  temp_min      numeric not null default 20,
  temp_max      numeric not null default 35,
  humidity_min  numeric not null default 30,
  humidity_max  numeric not null default 32,
  battery_alert numeric not null default 10,
  updated_at    timestamptz not null default now(),
  updated_by    uuid references auth.users (id)
);

insert into public.alert_thresholds (id) values (1) on conflict (id) do nothing;

alter table public.alert_thresholds enable row level security;

drop policy if exists "thresholds: admin read"   on public.alert_thresholds;
drop policy if exists "thresholds: admin update" on public.alert_thresholds;

-- Only admins can SEE the thresholds. Anyone else gets zero rows back.
create policy "thresholds: admin read" on public.alert_thresholds
  for select to authenticated using (public.is_admin());

-- Only admins can CHANGE the thresholds.
create policy "thresholds: admin update" on public.alert_thresholds
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- No insert/delete policies: the single row can't be added to or removed
-- from the app. (Your device backend can still read it with the
-- service_role key, which bypasses RLS.)

-- 3. Make your first admin -------------------------------------------------
-- First create the user in Supabase → Authentication → Users → Add user,
-- then replace the email below and run just this statement:
--
-- update public.profiles set role = 'Administrator'
-- where email = 'jilliannecireneo@email.com';
