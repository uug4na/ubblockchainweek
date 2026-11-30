-- Owner, 30 Nov: leads only need Star tasks and Merch (with Scan and Social tasks). ARDCoin, Games, Rewards, Leaderboard, Posters,
-- Hackathon and Research are for admins now (reviewers keep Research). Handing out a reward on Scan stays as it is.
do $mig$
declare f record; d text; n int;
begin
  for f in
    select * from (values
      ('staff_games'), ('staff_game_board'), ('staff_game_players'), ('staff_flappy'), ('staff_shagai'), ('staff_markets'), ('staff_market_act'),
      ('staff_reward_act'), ('staff_leaderboard'), ('staff_stars'), ('staff_star_person'), ('staff_posters'), ('staff_event_set'),
      ('staff_hack'), ('staff_hack_act'), ('staff_hack_chat'), ('staff_hack_chat_send'), ('staff_hack_pin')) v(name)
  loop
    select count(*) into n from pg_proc where pronamespace = 'public'::regnamespace and proname = f.name;
    if n <> 1 then raise exception '%: expected one function, found %', f.name, n; end if;
    select pg_get_functiondef(oid) into d from pg_proc where pronamespace = 'public'::regnamespace and proname = f.name;
    if (length(d) - length(replace(d, 'require_crew(''lead'')', ''))) / length('require_crew(''lead'')') <> 1 then raise exception '% changed', f.name; end if;
    execute replace(d, 'require_crew(''lead'')', 'require_crew(''admin'')');
  end loop;

  for f in
    select * from (values
      ('public.staff_ardcoin()', 'ubbw.rank(c.role) < 1 then perform ubbw.fail(''Only leads can see', 'ubbw.rank(c.role) < 2 then perform ubbw.fail(''Only admins can see'),
      ('public.staff_ardcoin_set(text,text)', 'ubbw.rank(c.role) < 1 then perform ubbw.fail(''Only leads can change', 'ubbw.rank(c.role) < 2 then perform ubbw.fail(''Only admins can change'),
      ('public.staff_rewards()', 'ubbw.rank(c.role) >= 1', 'ubbw.rank(c.role) >= 2'),
      ('ubbw.require_research()', 'ubbw.rank(c.role) < ubbw.rank(''lead'')', 'ubbw.rank(c.role) < ubbw.rank(''admin'')'),
      ('public.can_read_research()', 'ubbw.rank(''lead'')', 'ubbw.rank(''admin'')'),
      ('public.can_review_hack()', 'ubbw.rank(''lead'')', 'ubbw.rank(''admin'')'),
      ('ubbw.require_research()', 'for reviewers and leads', 'for reviewers and admins')) v(name, o, r)
  loop
    d := pg_get_functiondef(f.name::regprocedure);
    if (length(d) - length(replace(d, f.o, ''))) / length(f.o) <> 1 then raise exception '% changed', f.name; end if;
    execute replace(d, f.o, f.r);
  end loop;
end $mig$;
