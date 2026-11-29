-- Owner, 30 Nov: open Spend (ARDCoin and merch). The master lock (config paused = true) stays on for games, Meet, posters and
-- reward QRs. spend_open = true lets everyone swap; set it to false to lock Spend again.
insert into ubbw.config (key, value) values ('spend_open', 'true') on conflict (key) do update set value = excluded.value;

do $mig$
declare f regprocedure; d text; o text := 'perform ubbw.require_unpaused();';
begin
  foreach f in array array['public.app_redeem(text)'::regprocedure, 'public.app_ardcoin_swap(text, text, text)'::regprocedure] loop
    d := pg_get_functiondef(f);
    if (length(d) - length(replace(d, o, ''))) / length(o) <> 1 then raise exception '% changed: expected one lock check', f; end if;
    execute replace(d, o, 'if coalesce(ubbw.cfg(''spend_open''), ''false'') <> ''true'' then perform ubbw.require_unpaused(); end if;   -- 0123: Spend opens on its own');
  end loop;
end $mig$;
