-- Run AFTER 010 and after the new code is live and verified.
--
-- Teams are gone from the app. Nothing is deleted: the Teams tables (and the
-- unused groups table) move into a private schema that the API cannot reach, so
-- the data is kept and can be moved back. A second full copy also exists in the
-- restore_20261129 schema (see supabase/restore/RESTORE_20261129.md).

create schema if not exists archive_teams;

alter table if exists public.fan_private_ratings set schema archive_teams;
alter table if exists public.team_comments set schema archive_teams;
alter table if exists public.visit_comments set schema archive_teams;
alter table if exists public.team_restaurant_ratings set schema archive_teams;
alter table if exists public.team_restaurants set schema archive_teams;
alter table if exists public.team_fans set schema archive_teams;
alter table if exists public.team_members set schema archive_teams;
alter table if exists public.teams set schema archive_teams;
alter table if exists public.groups set schema archive_teams;

revoke all on schema archive_teams from public, anon, authenticated;
revoke all on all tables in schema archive_teams from public, anon, authenticated;

-- Every visit has an owner again (001_add_user_scoping.sql required this; it was
-- relaxed outside the repo). Safe now: 010 gave every ownerless visit an owner.
alter table visits alter column user_id set not null;
