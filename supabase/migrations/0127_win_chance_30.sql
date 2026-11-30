-- Owner, 30 Nov: chance games pay something in 30% of plays (Coin flip, Shagai, Scratch). Stakes, prizes, daily limits and
-- caps are unchanged. Devee (skill), Quiz Rush, Predictions (the market decides) and Proof of Meet are untouched.
--                before (0103)                      after
--   Coin flip    50% win, pays back 100%            30% win, pays back 60%
--   Shagai       69% money back or more, 98%        30% win, 54% (Balance pays nothing; lucky sides a little rarer)
--   Scratch      53% win anything, 96%              30% win anything, 54%

insert into ubbw.config (key, value) values ('flip_win', '0.3') on conflict (key) do update set value = excluded.value;

-- out of 960: 288 pay something, shared between the prizes as before
update ubbw.scratch_prizes set weight = case id
  when 'none' then 672 when 's10' then 170 when 's20' then 90 when 'jackpot' then 23 when 's100' then 5 else weight end
where id in ('none', 's10', 's20', 'jackpot', 's100');

-- sheep 0.349, goat 0.421, camel 0.12, horse 0.11 (were 0.39, 0.38, 0.12, 0.11)
create or replace function ubbw.shagai_bone() returns text language plpgsql volatile as $$
declare x double precision := random();
begin
  return case when x < 0.349 then 'sheep' when x < 0.77 then 'goat' when x < 0.89 then 'camel' else 'horse' end;
end $$;

do $mig$
declare f regprocedure := 'public.app_shagai_roll(integer)'; d text := pg_get_functiondef('public.app_shagai_roll(integer)'::regprocedure);
        o text := 'when ''pack'' then 1.5 when ''balance'' then 1 else 0 end';
begin
  if (length(d) - length(replace(d, o, ''))) / length(o) <> 1 then raise exception '% changed: expected one paytable', f; end if;
  execute replace(d, o, 'when ''pack'' then 1.5 else 0 end');
end $mig$;
