-- 0154: time spent in each game (owner, 2 Dec: "on the staff i need to know how much time spend on each game cause now
-- only devee shows the spending time"). Devee knows each run's length; the other games only save the moment of a play.
-- Now every game page counts the seconds it is open and on screen and sends them here every ~15 s.
-- New rows only: nothing existing is changed. Time is tracked from the day this goes live; earlier time is estimated (below).

create table if not exists ubbw.game_time (
  user_id    uuid not null references ubbw.profiles(id) on delete cascade,
  game       text not null check (game in ('coin', 'shagai', 'scratch', 'predict', 'quiz', 'meet', 'devee')),
  day        date not null,
  seconds    integer not null default 0 check (seconds >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, game, day)
);
alter table ubbw.game_time enable row level security; -- read and written only through the functions below

-- The app adds seconds. Each call counts at most 60 s, and no more than the time since this person's last report for that
-- game (+5 s slack), so a tampered phone can't add hours in one go.
create or replace function public.app_game_time(game text, seconds int) returns jsonb
language plpgsql security definer set search_path = ubbw, public, pg_temp as $$
declare me ubbw.profiles := ubbw.me_or_fail(); d date := (now() at time zone 'Asia/Ulaanbaatar')::date; s int;
begin
  if game not in ('coin', 'shagai', 'scratch', 'predict', 'quiz', 'meet', 'devee') then return jsonb_build_object('ok', false); end if;
  s := greatest(0, least(coalesce(seconds, 0), 60));
  if s = 0 then return jsonb_build_object('ok', true); end if;
  insert into ubbw.game_time as t (user_id, game, day, seconds, updated_at) values (me.id, game, d, s, now())
  on conflict (user_id, game, day) do update
    set seconds = t.seconds + least(excluded.seconds, ceil(extract(epoch from now() - t.updated_at))::int + 5),
        updated_at = now();
  return jsonb_build_object('ok', true);
end $$;

-- Past time (owner, 2 Dec: "i also wanna see preveous played time of each game calculate time and show").
-- Before tracking, games kept only the moment of each play, so time is estimated: one person's plays of one game less than
-- 5 min apart are one sitting; a sitting lasts from its first to its last play plus a few seconds per play (the time one
-- play takes: coin 45 s, shagai 60 s, scratch 90 s, prediction 90 s, quiz 60 s, meet 30 s; owner raised the first five
-- twice the same day: "need to increase shagai coinflip quiz rush scratch prediction time", "need to add more time").
-- Devee uses each run's real length.
create or replace function ubbw.game_time_estimate() returns table (user_id uuid, game text, day date, seconds int)
language sql stable set search_path = ubbw, public, pg_temp as $$
  with plays as (
    select f.user_id, 'coin'::text g, f.at from ubbw.flips f
    union all select r.user_id, 'shagai', r.at from ubbw.shagai_rolls r
    union all select s.user_id, 'scratch', s.bought_at from ubbw.scratch_tickets s
    union all select s.user_id, 'scratch', s.revealed_at from ubbw.scratch_tickets s where s.revealed_at is not null
    union all select b.user_id, 'predict', b.at from ubbw.bets b
    union all select q.user_id, 'quiz', q.at from ubbw.quiz_players q
    union all select q.user_id, 'quiz', q.at from ubbw.quiz_solves q
    union all select c.a, 'meet', c.created_at from ubbw.connections c
    union all select c.b, 'meet', c.created_at from ubbw.connections c
  ), dated as (
    select p.user_id, p.g, p.at, (p.at at time zone 'Asia/Ulaanbaatar')::date d,
           p.at - lag(p.at) over (partition by p.user_id, p.g, (p.at at time zone 'Asia/Ulaanbaatar')::date order by p.at) gap
    from plays p
  ), sat as (
    select x.*, sum(case when x.gap is null or x.gap > interval '5 minutes' then 1 else 0 end)
                  over (partition by x.user_id, x.g, x.d order by x.at) n
    from dated x
  ), sittings as (
    select s.user_id, s.g, s.d, extract(epoch from max(s.at) - min(s.at))
             + count(*) * case s.g when 'coin' then 45 when 'shagai' then 60 when 'scratch' then 90
                                   when 'predict' then 90 when 'quiz' then 60 else 30 end secs
    from sat s group by s.user_id, s.g, s.d, s.n
  )
  select st.user_id, st.g, st.d, round(sum(st.secs))::int from sittings st group by 1, 2, 3
  union all
  select r.user_id, 'devee', (r.started_at at time zone 'Asia/Ulaanbaatar')::date,
         round(sum(least(extract(epoch from r.ended_at - r.started_at), 1800)))::int
  from ubbw.flappy_runs r where r.ended_at is not null group by 1, 2, 3
$$;

-- Crew leads: one row per person, game and day. Where both exist, the larger of tracked and estimated time is shown
-- (on the day tracking starts, plays from before it only have the estimate). est = the number is an estimate.
create or replace function public.staff_game_time() returns jsonb
language plpgsql security definer set search_path = ubbw, public, pg_temp as $$
declare c ubbw.crew := ubbw.require_crew('lead');
begin
  return jsonb_build_object(
    'rows', coalesce((
      with e as (select * from ubbw.game_time_estimate()),
      m as (
        select coalesce(t.user_id, e.user_id) as user_id, coalesce(t.game, e.game) as game, coalesce(t.day, e.day) as day,
               coalesce(t.seconds, 0) tracked, coalesce(e.seconds, 0) est
        from ubbw.game_time t full join e on e.user_id = t.user_id and e.game = t.game and e.day = t.day
      )
      select jsonb_agg(jsonb_build_object('id', m.user_id, 'pass', p.pass_code, 'game', m.game, 'day', m.day,
                                          'seconds', greatest(m.tracked, m.est), 'est', m.est > m.tracked))
      from m join ubbw.profiles p on p.id = m.user_id
      where greatest(m.tracked, m.est) > 0), '[]'::jsonb),
    'since', (select min(day) from ubbw.game_time),
    'generatedAt', ubbw.ms(now()));
end $$;

revoke all on function ubbw.game_time_estimate() from public, anon;
revoke all on function public.app_game_time(text, int) from public, anon;
grant execute on function public.app_game_time(text, int) to authenticated;
revoke all on function public.staff_game_time() from public, anon;
grant execute on function public.staff_game_time() to authenticated;
