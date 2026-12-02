-- UB Hack: the 8 finalists (owner, 2 Dec, jury shortlist). Stage 2 = 'top20' (see src/lib/hack.ts stageLabel):
-- Relemma 17, Tamga/Catbyte 28, MilestoneLock/Nocturne Exiles 39, EcoTrace/Shugden 8, Ногоон барьцаа/mojuh 36,
-- Black Ledger 27, ProofQC/Genesis Block 16, GearProof/NUMx 21. Other teams are left as they are (closing stage 1
-- is the crew console's "Close stage 1" button).
-- app_hack_projects also returns member names, so the app's Top projects list shows who is in each team.
-- Undo: update ubbw.teams set stage = 'registered' where id in (…); restore app_hack_projects from 0041.

update ubbw.teams set stage = 'top20' where id in (17, 28, 39, 8, 36, 27, 16, 21) and stage = 'registered';

create or replace function public.app_hack_projects() returns jsonb
language plpgsql stable security definer set search_path = ubbw, public, pg_temp as $$
declare shown boolean := now() >= ubbw.projects_reveal_at();
begin
  return jsonb_build_object(
    'show', exists (select 1 from ubbw.teams where made_top20),
    'revealed', shown,
    'revealAt', (extract(epoch from ubbw.projects_reveal_at()) * 1000)::bigint,
    'projects', coalesce((
      select jsonb_agg(x.j order by x.o) from (
        select case when shown then jsonb_build_object(
                 'id', t.id, 'tracks', to_jsonb(t.tracks), 'final', t.stage = 'final', 'team', t.name,
                 'title', t.title, 'summary', t.summary, 'sourceUrl', t.source_url, 'demoUrl', t.demo_url, 'siteUrl', t.site_url,
                 'members', (select count(*) from ubbw.team_members m where m.team_id = t.id),
                 'people', coalesce((select jsonb_agg(p.name order by p.id <> t.leader, m.joined_at)
                                     from ubbw.team_members m join ubbw.profiles p on p.id = m.user_id where m.team_id = t.id), '[]'::jsonb))
               else jsonb_build_object('id', row_number() over (order by t.id), 'tracks', to_jsonb(t.tracks)) end as j,
               case when shown then row_number() over (order by (t.stage = 'final') desc, lower(t.name))
                    else row_number() over (order by t.id) end as o
        from ubbw.teams t where t.made_top20) x), '[]'::jsonb));
end $$;
