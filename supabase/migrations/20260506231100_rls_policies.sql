alter table public.profiles enable row level security;
alter table public.prayer_groups enable row level security;
alter table public.group_memberships enable row level security;
alter table public.prayer_requests enable row level security;
alter table public.prayer_request_groups enable row level security;
alter table public.prayer_request_updates enable row level security;
alter table public.group_invites enable row level security;
alter table public.device_push_tokens enable row level security;

-- Helpers
create or replace function public.can_access_group(target_group_id uuid, actor_id uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.prayer_groups g
    left join public.group_memberships gm on gm.group_id = g.id and gm.user_id = actor_id
    where g.id = target_group_id
      and (g.owner_id = actor_id or gm.user_id is not null)
  );
$$;

create or replace function public.can_manage_group(target_group_id uuid, actor_id uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.prayer_groups g
    left join public.group_memberships gm on gm.group_id = g.id and gm.user_id = actor_id
    where g.id = target_group_id
      and (
        g.owner_id = actor_id
        or gm.role in ('owner', 'admin')
        or gm.can_manage_members
      )
  );
$$;

-- Profiles
create policy "profiles_select_self_or_memberships"
on public.profiles
for select
using (
  auth.uid() = id
  or exists (
    select 1
    from public.group_memberships gm
    where gm.user_id = auth.uid()
      and gm.group_id in (
        select gm2.group_id from public.group_memberships gm2 where gm2.user_id = profiles.id
      )
  )
);

create policy "profiles_update_self"
on public.profiles
for update
using (auth.uid() = id)
with check (auth.uid() = id);

-- Prayer groups
create policy "prayer_groups_select_member_or_owner"
on public.prayer_groups
for select
using (public.can_access_group(id, auth.uid()));

create policy "prayer_groups_insert_owner_only"
on public.prayer_groups
for insert
with check (owner_id = auth.uid());

create policy "prayer_groups_update_manage_only"
on public.prayer_groups
for update
using (public.can_manage_group(id, auth.uid()))
with check (public.can_manage_group(id, auth.uid()));

create policy "prayer_groups_delete_owner_only"
on public.prayer_groups
for delete
using (owner_id = auth.uid());

-- Group memberships
create policy "group_memberships_select_group_access"
on public.group_memberships
for select
using (public.can_access_group(group_id, auth.uid()));

create policy "group_memberships_insert_manage_group"
on public.group_memberships
for insert
with check (public.can_manage_group(group_id, auth.uid()));

create policy "group_memberships_update_manage_group"
on public.group_memberships
for update
using (public.can_manage_group(group_id, auth.uid()))
with check (public.can_manage_group(group_id, auth.uid()));

create policy "group_memberships_delete_manage_group"
on public.group_memberships
for delete
using (public.can_manage_group(group_id, auth.uid()));

-- Prayer requests
create policy "prayer_requests_select_owner_member_or_public"
on public.prayer_requests
for select
using (
  is_public = true
  or owner_id = auth.uid()
  or exists (
    select 1
    from public.prayer_request_groups prg
    where prg.prayer_request_id = prayer_requests.id
      and public.can_access_group(prg.group_id, auth.uid())
  )
);

create policy "prayer_requests_insert_owner_only"
on public.prayer_requests
for insert
with check (owner_id = auth.uid());

create policy "prayer_requests_update_owner_or_group_editor"
on public.prayer_requests
for update
using (
  owner_id = auth.uid()
  or exists (
    select 1
    from public.prayer_request_groups prg
    join public.group_memberships gm
      on gm.group_id = prg.group_id
     and gm.user_id = auth.uid()
    where prg.prayer_request_id = prayer_requests.id
      and (gm.can_edit_prayer_requests or gm.role in ('owner', 'admin', 'editor'))
  )
)
with check (true);

-- Request to group links
create policy "prayer_request_groups_select_linked_visibility"
on public.prayer_request_groups
for select
using (
  public.can_access_group(group_id, auth.uid())
  or exists (
    select 1 from public.prayer_requests pr
    where pr.id = prayer_request_id and pr.is_public = true
  )
);

create policy "prayer_request_groups_write_owner_or_manage_group"
on public.prayer_request_groups
for all
using (
  exists (
    select 1 from public.prayer_requests pr
    where pr.id = prayer_request_id and pr.owner_id = auth.uid()
  )
  or public.can_manage_group(group_id, auth.uid())
)
with check (
  exists (
    select 1 from public.prayer_requests pr
    where pr.id = prayer_request_id and pr.owner_id = auth.uid()
  )
  or public.can_manage_group(group_id, auth.uid())
);

-- Request updates
create policy "prayer_request_updates_select_visible_requests"
on public.prayer_request_updates
for select
using (
  exists (
    select 1
    from public.prayer_requests pr
    where pr.id = prayer_request_updates.prayer_request_id
      and (
        pr.is_public = true
        or pr.owner_id = auth.uid()
        or exists (
          select 1
          from public.prayer_request_groups prg
          where prg.prayer_request_id = pr.id
            and public.can_access_group(prg.group_id, auth.uid())
        )
      )
  )
);

create policy "prayer_request_updates_insert_visible_requests"
on public.prayer_request_updates
for insert
with check (
  author_id = auth.uid()
  and exists (
    select 1
    from public.prayer_requests pr
    where pr.id = prayer_request_updates.prayer_request_id
      and (
        pr.owner_id = auth.uid()
        or pr.is_public = true
        or exists (
          select 1
          from public.prayer_request_groups prg
          where prg.prayer_request_id = pr.id
            and public.can_access_group(prg.group_id, auth.uid())
        )
      )
  )
);

-- Group invites
create policy "group_invites_select_manage_or_invited_email"
on public.group_invites
for select
using (
  public.can_manage_group(group_id, auth.uid())
  or (
    status = 'pending'
    and lower(invited_email) = lower((select email from auth.users where id = auth.uid()))
  )
);

create policy "group_invites_insert_manage_group"
on public.group_invites
for insert
with check (public.can_manage_group(group_id, auth.uid()) and invited_by_user_id = auth.uid());

create policy "group_invites_update_manage_group_or_self_accept"
on public.group_invites
for update
using (
  public.can_manage_group(group_id, auth.uid())
  or (
    status = 'pending'
    and lower(invited_email) = lower((select email from auth.users where id = auth.uid()))
  )
)
with check (true);

-- Push tokens
create policy "device_push_tokens_owner_rw"
on public.device_push_tokens
for all
using (user_id = auth.uid())
with check (user_id = auth.uid());
