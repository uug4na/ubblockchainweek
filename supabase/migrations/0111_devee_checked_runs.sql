-- Devee: server-checked runs (owner, 29 Nov: "since we have the game code we can add more powerful protection").
-- Before: the game sent its own score and the server only checked it wasn't faster than the pipes come, so a script could
-- start a run, wait ~2 minutes and claim 50 pipes (+5★ a run, +50★ a day).
-- Now:
--   1. The server picks each run's pipe layout (app_flappy_start sends it; the game flies it).
--   2. The game sends its flight log: every flap (time, height), every pipe passed (time, height), hits and pickups.
--   3. app_flappy_finish replays the flight with the game's own physics (60 steps a second, gravity 2000, flap −600):
--      every logged height must follow from the flaps before it; every pipe must be passed when the bird gets there
--      (forward speed 300) and through its gap, unless a hit or a star explains it; hits can't exceed the hearts;
--      tapping must look human; the run can't be faster than real time. Any miss: the run pays 0 and is marked with why.
--   4. Safety net: Devee profit is capped at +10★ a day per person (config devee_profit_daily).
-- A script now has to really fly the bird through the gaps in real time, and even then gains at most 10★ a day.

insert into ubbw.config (key, value) values ('devee_profit_daily', '10'), ('devee_check_pipes', '120')
on conflict (key) do update set value = excluded.value;

alter table ubbw.flappy_runs add column if not exists seed text;
alter table ubbw.flappy_runs add column if not exists height int;
alter table ubbw.flappy_runs add column if not exists flaps int;
alter table ubbw.flappy_runs add column if not exists check_note text;   -- why a run was refused (null = passed)

-- Pipe i of a run: where its gap sits (0–1000 along the allowed range) and how tall it is (236–250, the game's range).
create or replace function ubbw.devee_pipe(seed text, i int, out f int, out gap int)
language sql immutable as $$
  select (((hashtext(seed || ':f:' || i)::bigint % 1001) + 1001) % 1001)::int,
         236 + (((hashtext(seed || ':g:' || i)::bigint % 15) + 15) % 15)::int
$$;

-- The gap's centre on a screen h pixels tall, the same sum the game does (SeededPipeGenerator).
create or replace function ubbw.devee_gap_center(f int, gap int, h int) returns numeric
language sql immutable as $$
  select round(lo + f / 1000.0 * (hi - lo))
  from (select round(greatest(210 * (h / 1280.0), gap / 2.0 + 90)) lo,
               round(least(1040 * (h / 1280.0), h - gap / 2.0 - 90)) hi) x
$$;

create or replace function public.app_flappy_start() returns jsonb
language plpgsql security definer set search_path = ubbw, public, pg_temp as $$
declare me ubbw.profiles := ubbw.me_or_fail(); fee int := coalesce(ubbw.cfg('devee_entry'), '10')::int;
        lim int := ubbw.daily_cap(me.id, 'devee_daily', 10); rid uuid;
        sd text := substr(md5(random()::text || clock_timestamp()::text || me.id::text), 1, 16);
        n int := coalesce(ubbw.cfg('devee_check_pipes'), '120')::int;
begin
  perform ubbw.require_unpaused();
  perform 1 from ubbw.profiles where id = me.id for update;
  -- 0101: one run at a time. A run still open (closed tab, crash, or a script) ends now with nothing paid.
  update ubbw.flappy_runs set ended_at = now(), flagged = true, payout = 0, check_note = coalesce(check_note, 'left before the end')
   where user_id = me.id and ended_at is null;
  if (select count(*) from ubbw.flappy_runs where user_id = me.id and started_at >= ubbw.day0()) >= lim then
    perform ubbw.fail('That''s your ' || lim || ' Devee runs for today. Come back tomorrow.');
  end if;
  if ubbw.balance(me.id) < fee then perform ubbw.fail('Not enough stars. A run costs ' || fee || '★.'); end if;
  insert into ubbw.flappy_runs (user_id, entry, seed) values (me.id, fee, sd) returning id into rid;
  if fee > 0 then
    insert into ubbw.ledger (user_id, amount, kind, reason, ref) values (me.id, -fee, 'game', 'Devee run', 'devee');
  end if;
  return ubbw.me_view(me.id) || jsonb_build_object('id', rid, 'seed', sd,
    'pipes', (select jsonb_agg(jsonb_build_array(p.f, p.gap) order by i) from generate_series(0, n - 1) i, ubbw.devee_pipe(sd, i) p));
end $$;

-- The flight check. Returns null when the log holds up, else a short reason (kept on the run for the crew).
--   log: {h: screen height, f: [[ms, y], …] flaps, p: [[ms, y, frame ms], …] pipes passed, x: [ms, …] hits, i: [[ms, "h"|"s"], …] pickups}
--   A pass is logged with its frame's start (Phaser moves the sprite at the end of a frame, so y is the height then) and
--   the frame's length: the pass itself happened within that frame.
--   ms = game time since the bird took off; y = the bird's height on the screen (down is +)
create or replace function ubbw.devee_check(seed text, score int, hearts int, secs numeric, log jsonb) returns text
language plpgsql stable as $$
declare h int; nf int; np int; nx int; ni int; dt constant numeric := 1 / 60.0; g constant numeric := 2000; flapv constant numeric := -600;
        at numeric := 0; ay numeric; av numeric := 0; ev record; n int; pred numeric; vnow numeric; tol numeric;
        pf record; c numeric; te numeric; fr numeric; last_t numeric := 0; prev_flap numeric := null; gaps numeric[] := '{}'; k int := 0;
        maxp int := coalesce(nullif(current_setting('ubbw.devee_check_pipes', true), ''), '120')::int;
begin
  if log is null or jsonb_typeof(log) <> 'object' then return 'no flight log (old app)'; end if;
  h := (log->>'h')::int;
  if h is null or h < 1280 or h > 1680 then return 'bad screen size'; end if;
  if jsonb_typeof(log->'f') <> 'array' or jsonb_typeof(log->'p') <> 'array'
     or jsonb_typeof(coalesce(log->'x', '[]')) <> 'array' or jsonb_typeof(coalesce(log->'i', '[]')) <> 'array' then return 'bad flight log'; end if;
  nf := jsonb_array_length(log->'f'); np := jsonb_array_length(log->'p');
  nx := jsonb_array_length(coalesce(log->'x', '[]')); ni := jsonb_array_length(coalesce(log->'i', '[]'));
  if nf > 8000 or np > 600 or nx > 60 or ni > 100 then return 'flight log too long'; end if;
  if np <> score then return 'score doesn''t match the pipes passed'; end if;
  if score = 0 then return null; end if;                          -- nothing to pay, nothing to check
  if nf < score then return 'too few flaps for the pipes passed'; end if;
  if nx > 3 + hearts then return 'more hits than hearts'; end if;
  if ni > score / 8 + 2 then return 'too many pickups'; end if;

  -- replay the flight: anchor at take-off (middle of the screen, standing still), re-anchor at every flap
  ay := h / 2.0;
  for ev in
    select (e->>0)::numeric / 1000 t, (e->>1)::numeric y, 'f' kind, 0 idx, 0::numeric fms from jsonb_array_elements(log->'f') e
    union all
    select (e->>0)::numeric / 1000, (e->>1)::numeric, 'p', (o - 1)::int, coalesce((e->>2)::numeric, 0) / 1000 from jsonb_array_elements(log->'p') with ordinality x(e, o)
    order by 1, 3
  loop
    if ev.t is null or ev.y is null or ev.t < 0 then return 'bad flight log'; end if;
    if ev.t < last_t - 0.0005 and ev.kind = 'p' then return 'pipes out of order'; end if;
    last_t := greatest(last_t, ev.t);
    n := greatest(0, round((ev.t - at) * 60))::int;
    pred := ay + n * dt * av + g * dt * dt * n * (n + 1) / 2;
    vnow := av + n * g * dt;
    tol := 35 + abs(vnow) * 2 * dt + 0.03 * abs(pred - ay);
    if abs(ev.y - pred) > tol then
      return 'flight doesn''t follow the physics (' || ev.kind || ' at ' || round(ev.t, 2) || ' s)';
    end if;
    if ev.kind = 'f' then
      if prev_flap is not null then
        if ev.t - prev_flap < 0.04 then return 'flaps faster than a finger'; end if;
        gaps := gaps || (ev.t - prev_flap);
      end if;
      prev_flap := ev.t; at := ev.t; ay := ev.y; av := flapv;
    else
      k := ev.idx;
      te := (670 + 800 * k) / 300.0;                                -- the bird reaches pipe k's x at this time
      fr := ev.fms;                                                  -- the pass happened within [t, t + frame]
      if fr < 0 or fr > 1 then return 'bad flight log'; end if;
      if te < ev.t - 0.08 - 0.002 * te or te > ev.t + fr + 0.08 + 0.002 * te then return 'pipe ' || (k + 1) || ' passed at the wrong time'; end if;
      if k < maxp then
        select * into pf from ubbw.devee_pipe(seed, k);
        c := ubbw.devee_gap_center(pf.f, pf.gap, h);
        if abs(ev.y - c) > pf.gap / 2.0 + 30
           and not exists (select 1 from jsonb_array_elements(coalesce(log->'x', '[]')) x
                           where (x #>> '{}')::numeric / 1000 between ev.t - 1.8 and ev.t + 0.4)
           and not exists (select 1 from jsonb_array_elements(coalesce(log->'i', '[]')) i
                           where i->>1 = 's' and (i->>0)::numeric / 1000 between ev.t - 8.5 and ev.t) then
          return 'pipe ' || (k + 1) || ' passed outside its gap without a hit';
        end if;
      end if;
    end if;
  end loop;

  -- a person's taps vary; a metronome doesn't
  if cardinality(gaps) >= 20 and (select stddev_samp(x) from unnest(gaps) x) < 0.02 then return 'flaps too regular'; end if;
  -- the countdown is 3 s; the run can't have taken less real time than the flight
  if secs < last_t + 2 then return 'faster than real time'; end if;
  return null;
end $$;

drop function if exists public.app_flappy_finish(uuid, integer, integer, integer, integer, text);

create or replace function public.app_flappy_finish(run_id uuid, score integer, hits integer, hearts integer, stars integer, cause text, log jsonb default null)
returns jsonb
language plpgsql security definer set search_path = ubbw, public, pg_temp as $$
declare me ubbw.profiles := ubbw.me_or_fail(); r ubbw.flappy_runs; secs numeric; s int; note text; pay int := 0; capped boolean := false;
        room int; today_net int;
begin
  perform ubbw.require_unpaused();
  perform 1 from ubbw.profiles where id = me.id for update;
  select * into r from ubbw.flappy_runs f where f.id = run_id and f.user_id = me.id for update;
  if not found then perform ubbw.fail('Run not found.'); end if;
  if r.ended_at is not null then perform ubbw.fail('Run already saved.'); end if;
  secs := extract(epoch from now() - r.started_at);
  s := greatest(0, least(coalesce(app_flappy_finish.score, 0), 100000));
  perform set_config('ubbw.devee_check_pipes', coalesce(ubbw.cfg('devee_check_pipes'), '120'), true);
  if s > floor(secs * 0.4) + 1 then note := 'faster than the pipes come';
  elsif r.seed is null then note := 'run started on the old app';
  else note := ubbw.devee_check(r.seed, s, greatest(0, coalesce(app_flappy_finish.hearts, 0)), secs, log);
  end if;
  if note is null then
    pay := least(s / greatest(coalesce(ubbw.cfg('devee_pipes_per_star'), '10')::int, 1), coalesce(ubbw.cfg('devee_max_pay'), '30')::int);
    -- daily profit cap: today's Devee payouts minus entries (this run's entry included) stays at or under the cap
    select coalesce(sum(f.payout), 0) - coalesce(sum(f.entry), 0) into today_net
      from ubbw.flappy_runs f where f.user_id = me.id and f.started_at >= ubbw.day0();
    room := greatest(0, coalesce(ubbw.cfg('devee_profit_daily'), '10')::int - today_net);
    if pay > room then pay := room; capped := true; end if;
  end if;
  update ubbw.flappy_runs f set
    ended_at = now(),
    score  = s,
    hits   = greatest(0, least(coalesce(app_flappy_finish.hits, 0), 1000)),
    hearts = greatest(0, least(coalesce(app_flappy_finish.hearts, 0), 1000)),
    stars  = greatest(0, least(coalesce(app_flappy_finish.stars, 0), 1000)),
    cause  = case when app_flappy_finish.cause in ('pipe', 'fall') then app_flappy_finish.cause end,
    flagged = note is not null,
    check_note = note,
    height = case when jsonb_typeof(log) = 'object' then (log->>'h')::int end,
    flaps = case when jsonb_typeof(log->'f') = 'array' then jsonb_array_length(log->'f') end,
    payout = pay
  where f.id = r.id;
  if pay > 0 then
    insert into ubbw.ledger (user_id, amount, kind, reason, ref) values (me.id, pay, 'game', 'Devee: ' || s || ' pipes', 'devee-win');
  end if;
  return ubbw.me_view(me.id) || jsonb_build_object('payout', pay, 'flagged', note is not null, 'capped', capped,
    'best', (select coalesce(max(f.score), 0) from ubbw.flappy_runs f where f.user_id = me.id and f.ended_at is not null and not f.flagged));
end $$;

-- Crew Devee board: each run carries why it was refused (null = passed the check)
create or replace function public.staff_flappy() returns jsonb
language plpgsql security definer set search_path = ubbw, public, pg_temp as $$
declare c ubbw.crew := ubbw.require_crew('lead');
begin
  return jsonb_build_object(
    'players', coalesce((
      select jsonb_agg(x order by (x->>'best')::int desc, (x->>'runs')::int desc) from (
        select jsonb_build_object(
          'pass', p.pass_code, 'name', p.name, 'email', p.email,
          'runs', count(*),
          'finished', count(f.ended_at),
          'best', coalesce(max(f.score) filter (where f.ended_at is not null and not f.flagged), 0),
          'avg', coalesce(round(avg(f.score) filter (where f.ended_at is not null and not f.flagged), 1), 0),
          'seconds', coalesce(round(sum(extract(epoch from f.ended_at - f.started_at))), 0),
          'hits', coalesce(sum(f.hits), 0), 'hearts', coalesce(sum(f.hearts), 0), 'stars', coalesce(sum(f.stars), 0),
          'flagged', count(*) filter (where f.flagged),
          'first', ubbw.ms(min(f.started_at)), 'last', ubbw.ms(max(f.started_at))) x
        from ubbw.flappy_runs f join ubbw.profiles p on p.id = f.user_id
        group by p.id
      ) t), '[]'::jsonb),
    'runs', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', f.id, 'pass', p.pass_code, 'name', p.name, 'at', ubbw.ms(f.started_at),
        'seconds', case when f.ended_at is null then null else round(extract(epoch from f.ended_at - f.started_at)) end,
        'score', f.score, 'hits', f.hits, 'hearts', f.hearts, 'stars', f.stars, 'cause', f.cause, 'flagged', f.flagged, 'note', f.check_note)
        order by f.started_at desc)
      from (select * from ubbw.flappy_runs order by started_at desc limit 2000) f join ubbw.profiles p on p.id = f.user_id), '[]'::jsonb),
    'generatedAt', ubbw.ms(now()));
end $$;

revoke all on function public.app_flappy_finish(uuid, integer, integer, integer, integer, text, jsonb) from public, anon;
grant execute on function public.app_flappy_finish(uuid, integer, integer, integer, integer, text, jsonb) to authenticated;
revoke all on function ubbw.devee_check(text, integer, integer, numeric, jsonb), ubbw.devee_pipe(text, integer), ubbw.devee_gap_center(integer, integer, integer) from public, anon, authenticated;
