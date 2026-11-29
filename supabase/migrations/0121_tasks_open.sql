-- Owner, 30 Nov: open the social tasks only. The master lock (config paused = true) stays on for games, Meet, posters,
-- reward QRs, ARDCoin and merch. tasks_open = true lets everyone send task screenshots; set it to false to lock them again.
insert into ubbw.config (key, value) values ('tasks_open', 'true') on conflict (key) do update set value = excluded.value;

do $mig$
declare d text := pg_get_functiondef('public.app_task(text, text, text)'::regprocedure);
        o text := 'perform ubbw.require_unpaused();';
begin
  if (length(d) - length(replace(d, o, ''))) / length(o) <> 1 then raise exception 'app_task changed: expected one lock check'; end if;
  execute replace(d, o, 'if coalesce(ubbw.cfg(''tasks_open''), ''false'') <> ''true'' then perform ubbw.require_unpaused(); end if;   -- 0121: tasks open on their own');
end $mig$;
