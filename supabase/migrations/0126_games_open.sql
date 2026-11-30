-- Owner, 30 Nov: open the Games section (Shagai, Coin flip, Devee, Scratch, Predictions, Quiz Rush, Proof of Meet).
-- games_open = true lets everyone play; set it to false to lock the games again. Odds, stakes, daily limits and caps unchanged.
insert into ubbw.config (key, value) values ('games_open', 'true') on conflict (key) do update set value = excluded.value;

do $mig$
declare f regprocedure; d text; o text := 'perform ubbw.require_unpaused();';
begin
  foreach f in array array[
    'public.app_shagai_roll(integer)', 'public.app_coinflip(text, integer)', 'public.app_flappy_start()',
    'public.app_flappy_finish(uuid, integer, integer, integer, integer, text, jsonb)',
    'public.app_scratch_buy()', 'public.app_scratch_reveal(uuid)', 'public.app_bet(text, integer, integer)',
    'public.app_quiz_join()', 'public.app_quiz_guess(bigint, text)',
    'public.app_meet_request(text, bigint, text)', 'public.app_meet_answer(uuid, boolean)', 'public.app_meet_icebreaker(text, text)'
  ]::regprocedure[] loop
    d := pg_get_functiondef(f);
    if (length(d) - length(replace(d, o, ''))) / length(o) <> 1 then raise exception '% changed: expected one lock check', f; end if;
    execute replace(d, o, 'if coalesce(ubbw.cfg(''games_open''), ''false'') <> ''true'' then perform ubbw.require_unpaused(); end if;   -- 0126: games open on their own');
  end loop;
end $mig$;
