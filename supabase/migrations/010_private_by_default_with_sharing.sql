-- Restore point taken first: schema restore_20261129 (copy of every table touched
-- here, plus a snapshot of all policies). See supabase/restore/RESTORE_20261129.md.
--
-- Goal: back to a simple personal app. Every user's visits (receipts + reviews)
-- are private. Only the owner can read/write them. The owner may share
-- read-only access with specific users and revoke it at any time. All of it is
-- enforced by Row Level Security / grants, not by app code.

-- 1. Remove every cross-user path that existed on visits: the team-fan policy
--    and the (unused) group policies. The group policies had also replaced the
--    original per-user policies, leaving owners unable to read their own rows.
drop policy if exists "Fans or public-team viewers can see team visits" on visits;
drop policy if exists select_group_visits on visits;
drop policy if exists insert_group_visits on visits;
drop policy if exists update_group_visits on visits;
drop policy if exists delete_group_visits on visits;

-- 2. Owner-only policies on visits (same shape as 001_add_user_scoping.sql).
drop policy if exists "Users can view their own visits" on visits;
drop policy if exists "Users can insert their own visits" on visits;
drop policy if exists "Users can update their own visits" on visits;
drop policy if exists "Users can delete their own visits" on visits;

create policy "Users can view their own visits"
  on visits for select using (auth.uid() = user_id);
create policy "Users can insert their own visits"
  on visits for insert with check (auth.uid() = user_id);
create policy "Users can update their own visits"
  on visits for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own visits"
  on visits for delete using (auth.uid() = user_id);

-- 3. Five visits created while the site was open have no owner (4 personal,
--    1 that was tagged to a team). Assign them to the admin account
--    (55359a5b... = seanrmulcahy@gmail.com), as agreed.
update visits set user_id = '55359a5b-b87c-4f72-aa7b-af2f26116874' where user_id is null;

-- 4. Profiles: display name (shown in the share picker) and an admin flag.
--    profiles has no insert/update policy for users, so neither can be edited
--    by a user; only the service role (server code) writes them.
alter table profiles add column if not exists display_name text;
alter table profiles add column if not exists is_admin boolean not null default false;

update profiles set is_admin = true, display_name = 'Sean'
  where user_id = '55359a5b-b87c-4f72-aa7b-af2f26116874';
update profiles set display_name = 'Melissa'
  where user_id = 'e979e9e6-8360-40d6-9f37-6ff9bd26c376';

-- Access is granted by the admin now, so the 7-day trial / paywall must not
-- lock out people the admin created.
update profiles set paid = true where paid = false;

-- 5. Login codes. Only a hash is stored. RLS on with no policies plus revoked
--    grants means only the service role (server code) can touch this table.
create table if not exists login_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code_hash text unique not null,
  created_at timestamptz not null default now()
);
alter table login_codes enable row level security;
revoke all on login_codes from anon, authenticated;

-- 6. Sharing. visit_id null = "all my visits". Grantees get read-only access.
create table if not exists visit_shares (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  grantee_id uuid not null references auth.users(id) on delete cascade,
  visit_id text references visits(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (owner_id <> grantee_id)
);
create unique index if not exists visit_shares_one_visit
  on visit_shares(owner_id, grantee_id, visit_id) where visit_id is not null;
create unique index if not exists visit_shares_all
  on visit_shares(owner_id, grantee_id) where visit_id is null;
create index if not exists visit_shares_grantee_idx on visit_shares(grantee_id);

alter table visit_shares enable row level security;

create policy "Owner or grantee can see a share"
  on visit_shares for select
  using (auth.uid() = owner_id or auth.uid() = grantee_id);

create policy "Owner can share their own visits"
  on visit_shares for insert
  with check (
    auth.uid() = owner_id
    and (visit_id is null or exists (
      select 1 from visits v where v.id = visit_shares.visit_id and v.user_id = auth.uid()
    ))
  );

create policy "Owner can revoke a share"
  on visit_shares for delete using (auth.uid() = owner_id);

-- 7. What a grantee may read: shared rows only, and never private_notes (RLS is
--    row-level, so the column is withheld by exposing a view instead of
--    granting a select policy on visits). The view runs with owner rights but
--    filters on auth.uid() itself.
create or replace view shared_visits as
select
  v.id, v.user_id as owner_id, p.display_name as owner_name,
  v.restaurant, v.location, v.date, v.occasion, v.companions, v.overall_rating,
  v.summary, v.service_notes, v.food_items, v.items_considered, v.items_passed_on,
  v.want_to_try_next_time, v.total_spent, v.price_per_person, v.wait_time_minutes,
  v.atmosphere, v.cleanliness, v.overall_value, v.photos,
  v.baldy_rating, v.baldy_review_url, v.critic_name, v.created_at
from visits v
left join profiles p on p.user_id = v.user_id
where exists (
  select 1 from visit_shares s
  where s.grantee_id = auth.uid()
    and s.owner_id = v.user_id
    and (s.visit_id is null or s.visit_id = v.id)
);
revoke all on shared_visits from public, anon;
grant select on shared_visits to authenticated;

-- 8. Names only (no emails, no data), so a user can pick who to share with.
create or replace view user_directory as
select user_id as id, coalesce(display_name, 'User') as display_name
from profiles
where user_id <> auth.uid();
revoke all on user_directory from public, anon;
grant select on user_directory to authenticated;
