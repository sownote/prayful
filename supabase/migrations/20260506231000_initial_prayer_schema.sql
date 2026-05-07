-- Initial production schema for Prayer App.
-- Includes auth profile sync, groups, memberships, requests, updates, invites, and push tokens.

create extension if not exists "pgcrypto";

create type public.membership_role as enum ('owner', 'admin', 'editor', 'viewer');
create type public.invite_status as enum ('pending', 'accepted', 'revoked', 'expired');

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  locale text not null default 'en',
  region text not null default 'US',
  is_premium boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.prayer_groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  is_public_group boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists prayer_groups_owner_name_idx
  on public.prayer_groups (owner_id, lower(name));

create table if not exists public.group_memberships (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.prayer_groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.membership_role not null default 'viewer',
  can_edit_prayer_requests boolean not null default false,
  can_manage_members boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (group_id, user_id)
);

create table if not exists public.prayer_requests (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  target_name text not null,
  request_details text not null,
  is_public boolean not null default false,
  is_answered boolean not null default false,
  is_deleted boolean not null default false,
  prayer_realtime_updates_enabled boolean not null default false,
  prayer_reminder_enabled boolean not null default false,
  prayer_reminder_at timestamptz null,
  praise_report_text text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists prayer_requests_owner_idx on public.prayer_requests(owner_id);
create index if not exists prayer_requests_public_idx on public.prayer_requests(is_public, is_deleted, is_answered);

create table if not exists public.prayer_request_groups (
  prayer_request_id uuid not null references public.prayer_requests(id) on delete cascade,
  group_id uuid not null references public.prayer_groups(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (prayer_request_id, group_id)
);

create table if not exists public.prayer_request_updates (
  id uuid primary key default gen_random_uuid(),
  prayer_request_id uuid not null references public.prayer_requests(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  update_text text not null,
  created_at timestamptz not null default now()
);

create index if not exists prayer_request_updates_request_idx
  on public.prayer_request_updates(prayer_request_id, created_at desc);

create table if not exists public.group_invites (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.prayer_groups(id) on delete cascade,
  invited_by_user_id uuid not null references public.profiles(id) on delete cascade,
  invited_email text not null,
  invite_token text not null unique,
  role public.membership_role not null default 'viewer',
  can_edit_prayer_requests boolean not null default false,
  can_manage_members boolean not null default false,
  status public.invite_status not null default 'pending',
  expires_at timestamptz not null,
  accepted_at timestamptz null,
  accepted_by_user_id uuid null references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists group_invites_email_idx on public.group_invites(lower(invited_email));
create index if not exists group_invites_group_idx on public.group_invites(group_id, status);

create table if not exists public.device_push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  expo_push_token text not null,
  device_platform text not null check (device_platform in ('ios', 'android', 'web')),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, expo_push_token)
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists set_prayer_groups_updated_at on public.prayer_groups;
create trigger set_prayer_groups_updated_at
before update on public.prayer_groups
for each row execute function public.set_updated_at();

drop trigger if exists set_group_memberships_updated_at on public.group_memberships;
create trigger set_group_memberships_updated_at
before update on public.group_memberships
for each row execute function public.set_updated_at();

drop trigger if exists set_prayer_requests_updated_at on public.prayer_requests;
create trigger set_prayer_requests_updated_at
before update on public.prayer_requests
for each row execute function public.set_updated_at();

drop trigger if exists set_group_invites_updated_at on public.group_invites;
create trigger set_group_invites_updated_at
before update on public.group_invites
for each row execute function public.set_updated_at();

-- Profile auto-create on auth signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();
