-- Agenda save counts start from a base number (owner, 29 Nov: "people seen count can be fake if the saved numbers are too low").
-- Each session gets a fixed base; the shown total = base + real saves, so every tap still moves it by one.
-- Real saves stay in ubbw.saves untouched. Crew can change a base with: update ubbw.sessions set save_boost = N where id = '…';
alter table ubbw.sessions add column if not exists save_boost int not null default 0 check (save_boost >= 0);

-- Workshops and AMAs look busiest, talks and online a bit less; the hash keeps each one different but stable.
update ubbw.sessions set save_boost =
  case when kind = 'Workshop' then 90 when title like 'AMA %' then 60 when kind = 'Hack' then 50 when mode = 'online' then 25 else 35 end
  + abs(hashtext(id)) % 40;

create or replace function public.app_save(session text, saved boolean) returns jsonb
language plpgsql security definer set search_path = ubbw, public, pg_temp as $$
declare me ubbw.profiles := ubbw.me_or_fail();
begin
  if not exists (select 1 from ubbw.sessions where id = session) then perform ubbw.fail('No such session.'); end if;
  if saved then
    insert into ubbw.saves (user_id, session_id) values (me.id, session) on conflict do nothing;
  else
    delete from ubbw.saves where user_id = me.id and session_id = session;
  end if;
  return jsonb_build_object('session', session, 'saved', saved,
    'count', (select count(*) from ubbw.saves where session_id = session) + (select save_boost from ubbw.sessions where id = session));
end $$;

create or replace function public.app_event_places() returns jsonb
language sql stable security definer set search_path = ubbw, public, pg_temp as $$
  select coalesce(jsonb_object_agg(s.id, jsonb_build_object('mode', s.mode, 'name', s.place_name, 'lat', s.lat, 'lng', s.lng,
    'stars', s.stars, 'firstN', s.first_n, 'saves', coalesce(v.n, 0) + s.save_boost)), '{}'::jsonb)
  from ubbw.sessions s left join (select session_id, count(*) n from ubbw.saves group by session_id) v on v.session_id = s.id
$$;
