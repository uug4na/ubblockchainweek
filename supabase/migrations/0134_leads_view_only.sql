-- Owner, 30 Nov: leads see ARDCoin, Games, Rewards, Leaderboard, Posters, Hackathon and Research but can't change anything there.
-- Reading stays as it was; the functions that change something need an admin (reviewers keep working in Research).
create or replace function ubbw.require_research_edit() returns ubbw.crew language plpgsql as $$
declare c ubbw.crew := ubbw.require_research();
begin
  if c.role = 'lead' then perform ubbw.fail('Needs an admin account.'); end if;
  return c;
end $$;

do $mig$
declare f record; d text;
begin
  for f in
    select * from (values
      ('public.staff_market_act', 'require_crew(''lead'')', 'require_crew(''admin'')'),
      ('public.staff_reward_act', 'require_crew(''lead'')', 'require_crew(''admin'')'),
      ('public.staff_event_set', 'require_crew(''lead'')', 'require_crew(''admin'')'),
      ('public.staff_hack_act', 'require_crew(''lead'')', 'require_crew(''admin'')'),
      ('public.staff_hack_chat_send', 'require_crew(''lead'')', 'require_crew(''admin'')'),
      ('public.staff_hack_pin', 'require_crew(''lead'')', 'require_crew(''admin'')'),
      ('public.staff_ardcoin_set', 'ubbw.rank(c.role) < 1 then perform ubbw.fail(''Only leads', 'ubbw.rank(c.role) < 2 then perform ubbw.fail(''Only admins'),
      ('public.staff_research_qualify', 'ubbw.require_research()', 'ubbw.require_research_edit()'),
      ('public.staff_research_chat_send', 'ubbw.require_research()', 'ubbw.require_research_edit()'),
      ('public.staff_research_pin', 'ubbw.require_research()', 'ubbw.require_research_edit()')) v(name, o, r)
  loop
    d := pg_get_functiondef(f.name::regproc);
    if (length(d) - length(replace(d, f.o, ''))) / length(f.o) <> 1 then raise exception '% changed', f.name; end if;
    execute replace(d, f.o, f.r);
  end loop;
end $mig$;
