-- Owner, 1 Dec: research (The Future of Money) registration and abstract submissions end today, 1 Dec 23:59 Ulaanbaatar time
-- (was 30 Nov). Live definitions, only the date and the closing message change.

CREATE OR REPLACE FUNCTION ubbw.research_open()
 RETURNS boolean
 LANGUAGE sql
 STABLE
AS $function$ select now() <= timestamptz '2026-12-01 23:59:59+08' $function$;

CREATE OR REPLACE FUNCTION ubbw.my_open_research_team()
 RETURNS ubbw.research_teams
 LANGUAGE plpgsql
AS $function$
declare p ubbw.profiles := ubbw.me_or_fail(); t ubbw.research_teams;
begin
  if not ubbw.research_open() then perform ubbw.fail('Registration closed on 1 December at 23:59.'); end if;
  select * into t from ubbw.my_research_team(p.id);
  if t.id is null then perform ubbw.fail('Create or join a research team first.'); end if;
  return t;
end $function$;

CREATE OR REPLACE FUNCTION public.app_research_team_create(name text, themes integer[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'ubbw', 'public', 'pg_temp'
AS $function$
declare p ubbw.profiles := ubbw.me_or_fail(); n text := left(btrim(coalesce(app_research_team_create.name, '')), 40); th smallint[]; t ubbw.research_teams;
begin
  if not ubbw.research_open() then perform ubbw.fail('Registration closed on 1 December at 23:59.'); end if;
  if (ubbw.my_research_team(p.id)).id is not null then perform ubbw.fail('You''re already in a research team.'); end if;
  if length(n) < 2 then perform ubbw.fail('Give your team a name.'); end if;
  th := ubbw.clean_themes(app_research_team_create.themes);
  if exists (select 1 from ubbw.research_teams where lower(research_teams.name) = lower(n)) then perform ubbw.fail('That team name is taken.'); end if;
  insert into ubbw.research_teams (code, name, themes, leader) values (ubbw.new_research_code(), n, th, p.id) returning * into t;
  insert into ubbw.research_team_members (team_id, user_id) values (t.id, p.id);
  return public.app_research();
end $function$;

CREATE OR REPLACE FUNCTION public.app_research_team_join(code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'ubbw', 'public', 'pg_temp'
AS $function$
declare p ubbw.profiles := ubbw.me_or_fail(); t ubbw.research_teams;
begin
  if not ubbw.research_open() then perform ubbw.fail('Registration closed on 1 December at 23:59.'); end if;
  if (ubbw.my_research_team(p.id)).id is not null then perform ubbw.fail('You''re already in a research team.'); end if;
  select * into t from ubbw.research_teams where research_teams.code = upper(btrim(coalesce(app_research_team_join.code, '')));
  if not found then perform ubbw.fail('No research team with that code.'); end if;
  insert into ubbw.research_team_members (team_id, user_id) values (t.id, p.id);
  return public.app_research();
end $function$;
