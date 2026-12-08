-- PLAYMATE core schema. Safe to apply repeatedly to an existing Supabase project.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  city text default 'islamabad',
  rating numeric(3,2) not null default 5.00,
  total_reviews integer not null default 0,
  matches_played integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.profiles add column if not exists display_name text;
alter table public.profiles add column if not exists city text default 'islamabad';
alter table public.profiles add column if not exists rating numeric(3,2) not null default 5.00;
alter table public.profiles add column if not exists total_reviews integer not null default 0;
alter table public.profiles add column if not exists matches_played integer not null default 0;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(), organizer_id uuid references public.profiles(id) on delete set null,
  sport_id text not null, activity_type text not null default 'venue_based', title text not null, description text,
  city text not null default 'worldwide', area text not null default '', venue_name text,
  latitude double precision, longitude double precision, starts_at timestamptz not null,
  total_players integer not null default 2, confirmed_players integer not null default 0,
  price_per_person numeric(12,2) not null default 0, pricing_mode text not null default 'fixed',
  skill_level text not null default 'All Levels', required_positions text, status text not null default 'open',
  is_tournament boolean not null default false, team_a_name text not null default 'Team 1', team_b_name text not null default 'Team 2',
  team_a_score integer not null default 0, team_b_score integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.activities add column if not exists is_tournament boolean not null default false;
alter table public.activities add column if not exists team_a_name text not null default 'Team 1';
alter table public.activities add column if not exists team_b_name text not null default 'Team 2';
alter table public.activities add column if not exists team_a_score integer not null default 0;
alter table public.activities add column if not exists team_b_score integer not null default 0;

create table if not exists public.activity_joins (
  activity_id uuid not null references public.activities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  join_quantity integer not null default 1 check (join_quantity >= 0),
  team_side text check (team_side in ('A','B')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  primary key(activity_id,user_id)
);
alter table public.activity_joins add column if not exists join_quantity integer not null default 1;
alter table public.activity_joins add column if not exists team_side text;
alter table public.activity_joins add column if not exists updated_at timestamptz not null default now();

create table if not exists public.sport_stats (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
  sport_id text not null, matches_played integer not null default 0, score_points integer not null default 0,
  sport_rating numeric(3,2) not null default 5.00, updated_at timestamptz not null default now(), unique(user_id,sport_id)
);
create table if not exists public.match_reviews (
  id uuid primary key default gen_random_uuid(), activity_id uuid not null references public.activities(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  target_user_id uuid not null references public.profiles(id) on delete cascade,
  sport_id text not null, rating integer not null check (rating between 1 and 5), comment text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into public.profiles(id,display_name) values(new.id,coalesce(new.raw_user_meta_data->>'display_name',split_part(new.email,'@',1))) on conflict(id) do nothing; return new; end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.recalculate_profile_rating() returns trigger language plpgsql security definer set search_path=public as $$
begin update public.profiles set rating=(select coalesce(avg(rating),5) from public.match_reviews where target_user_id=new.target_user_id), total_reviews=(select count(*) from public.match_reviews where target_user_id=new.target_user_id), updated_at=now() where id=new.target_user_id; return new; end $$;
drop trigger if exists match_review_rating_update on public.match_reviews;
create trigger match_review_rating_update after insert on public.match_reviews for each row execute function public.recalculate_profile_rating();

alter table public.profiles enable row level security;
alter table public.activities enable row level security;
alter table public.activity_joins enable row level security;
alter table public.sport_stats enable row level security;
alter table public.match_reviews enable row level security;
drop policy if exists profiles_read on public.profiles; create policy profiles_read on public.profiles for select using(true);
drop policy if exists profiles_update_self on public.profiles; create policy profiles_update_self on public.profiles for update using(auth.uid()=id) with check(auth.uid()=id);
drop policy if exists activities_read on public.activities; create policy activities_read on public.activities for select using(true);
drop policy if exists activities_insert_auth on public.activities; create policy activities_insert_auth on public.activities for insert with check(auth.uid()=organizer_id);
drop policy if exists activities_update_auth on public.activities; create policy activities_update_auth on public.activities for update using(auth.uid() is not null);
drop policy if exists joins_read on public.activity_joins; create policy joins_read on public.activity_joins for select using(true);
drop policy if exists joins_write_self on public.activity_joins; create policy joins_write_self on public.activity_joins for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
drop policy if exists stats_read on public.sport_stats; create policy stats_read on public.sport_stats for select using(true);
drop policy if exists stats_write_self on public.sport_stats; create policy stats_write_self on public.sport_stats for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
drop policy if exists reviews_read on public.match_reviews; create policy reviews_read on public.match_reviews for select using(true);
drop policy if exists reviews_insert_self on public.match_reviews; create policy reviews_insert_self on public.match_reviews for insert with check(auth.uid()=reviewer_id);
