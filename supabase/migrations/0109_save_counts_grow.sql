-- Agenda save counts grow over time (owner, 29 Nov: "the numbers should be dynamic").
-- Shown total = real saves + base (0108) + growth. Growth rises smoothly from 0 now to +60% of the base at the
-- session's start, then stays. It only ever goes up, so nobody sees a number drop between visits.
create or replace function ubbw.save_shown(s ubbw.sessions, real_n bigint) returns int
language sql stable as $$
  select (coalesce(real_n, 0) + s.save_boost + floor(s.save_boost * 0.6 * power(greatest(0, least(1,
    extract(epoch from now() - timestamptz '2026-11-29 12:00+08')
    / nullif(extract(epoch from s.starts_at - timestamptz '2026-11-29 12:00+08'), 0))), 0.8)))::int
$$;

create or replace function public.app_save(session text, saved boolean) returns jsonb
language plpgsql security definer set search_path = ubbw, public, pg_temp as $$
declare me ubbw.profiles := ubbw.me_or_fail(); s ubbw.sessions;
begin
  select * into s from ubbw.sessions where id = session;
  if not found then perform ubbw.fail('No such session.'); end if;
  if saved then
    insert into ubbw.saves (user_id, session_id) values (me.id, session) on conflict do nothing;
  else
    delete from ubbw.saves where user_id = me.id and session_id = session;
  end if;
  return jsonb_build_object('session', session, 'saved', saved,
    'count', ubbw.save_shown(s, (select count(*) from ubbw.saves where session_id = session)));
end $$;

create or replace function public.app_event_places() returns jsonb
language sql stable security definer set search_path = ubbw, public, pg_temp as $$
  select coalesce(jsonb_object_agg(s.id, jsonb_build_object('mode', s.mode, 'name', s.place_name, 'lat', s.lat, 'lng', s.lng,
    'stars', s.stars, 'firstN', s.first_n, 'saves', ubbw.save_shown(s, v.n))), '{}'::jsonb)
  from ubbw.sessions s left join (select session_id, count(*) n from ubbw.saves group by session_id) v on v.session_id = s.id
$$;
