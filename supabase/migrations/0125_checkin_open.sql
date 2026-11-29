-- Owner, 30 Nov: open check-in (session posters and booth reward QRs). The master lock (config paused = true) stays on for
-- games and Meet. checkin_open = true lets everyone check in; set it to false to lock it again. Time, place and first-30 rules unchanged.
insert into ubbw.config (key, value) values ('checkin_open', 'true') on conflict (key) do update set value = excluded.value;

do $mig$
declare f regprocedure; d text; o text := 'perform ubbw.require_unpaused();';
begin
  foreach f in array array['public.app_checkin(text, text, double precision, double precision, double precision)'::regprocedure, 'public.app_claim_reward(text, text)'::regprocedure] loop
    d := pg_get_functiondef(f);
    if (length(d) - length(replace(d, o, ''))) / length(o) <> 1 then raise exception '% changed: expected one lock check', f; end if;
    execute replace(d, o, 'if coalesce(ubbw.cfg(''checkin_open''), ''false'') <> ''true'' then perform ubbw.require_unpaused(); end if;   -- 0125: check-in opens on its own');
  end loop;
end $mig$;
