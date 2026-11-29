-- Agenda saves count (owner, 29 Nov: "show how many people saved to make more hype").
-- Saves used to live only on each phone; now each save is also kept here so the Agenda can show "N saved".
-- Nothing here touches stars. Only the per-session totals are public; who saved what stays private.

create table if not exists ubbw.saves (
  user_id uuid not null references ubbw.profiles(id) on delete cascade,
  session_id text not null references ubbw.sessions(id) on delete cascade,
  at timestamptz not null default now(),
  primary key (user_id, session_id)
);
create index if not exists saves_session_idx on ubbw.saves (session_id);
alter table ubbw.saves enable row level security;
revoke all on ubbw.saves from public, anon, authenticated;

-- Save or unsave one session; answers that session's new total.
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
  return jsonb_build_object('session', session, 'saved', saved, 'count', (select count(*) from ubbw.saves where session_id = session));
end $$;

-- First open on a phone: add the saves this phone already had, answer the full list (so other phones match too).
create or replace function public.app_saves_sync(ids text[]) returns jsonb
language plpgsql security definer set search_path = ubbw, public, pg_temp as $$
declare me ubbw.profiles := ubbw.me_or_fail();
begin
  insert into ubbw.saves (user_id, session_id)
  select me.id, s.id from ubbw.sessions s where s.id = any (coalesce(ids, '{}')) on conflict do nothing;
  return jsonb_build_object('ids', coalesce((select jsonb_agg(session_id order by at) from ubbw.saves where user_id = me.id), '[]'::jsonb));
end $$;

revoke all on function public.app_save(text, boolean), public.app_saves_sync(text[]) from public, anon;
grant execute on function public.app_save(text, boolean), public.app_saves_sync(text[]) to authenticated;

-- The Agenda's per-session info gains 'saves' (the total). Same function, same grants (anyone can read it).
create or replace function public.app_event_places() returns jsonb
language sql stable security definer set search_path = ubbw, public, pg_temp as $$
  select coalesce(jsonb_object_agg(s.id, jsonb_build_object('mode', s.mode, 'name', s.place_name, 'lat', s.lat, 'lng', s.lng,
    'stars', s.stars, 'firstN', s.first_n, 'saves', coalesce(v.n, 0))), '{}'::jsonb)
  from ubbw.sessions s left join (select session_id, count(*) n from ubbw.saves group by session_id) v on v.session_id = s.id
$$;
