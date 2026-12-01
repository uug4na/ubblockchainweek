-- 0147: poster check-in no longer asks where the phone is (owner, 1 Dec: remove the QR location check, keep the Agenda map).
-- Same function as live, with the place / distance lines removed. Event places (maps, directions) are untouched.
CREATE OR REPLACE FUNCTION public.app_checkin(session_id text, sig text, lat double precision, lng double precision, acc double precision)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'ubbw', 'public', 'pg_temp'
AS $function$
declare p ubbw.profiles := ubbw.me_or_fail(); s ubbw.sessions; got int;
begin
  if coalesce(ubbw.cfg('checkin_open'), 'false') <> 'true' then perform ubbw.require_unpaused(); end if;   -- 0125: check-in opens on its own   -- 0075: paused for everyone but the preview accounts
  select * into s from ubbw.sessions where id = lower(session_id);
  if not found or ubbw.poster_sig(s.id) <> upper(coalesce(sig, '')) then
    perform ubbw.fail('This poster isn''t valid any more. Scan the poster at the event.');
  end if;
  if s.mode = 'online' then
    perform ubbw.fail('“' || s.title || '” is online. Watching it? Open Stars → Watch online.');
  end if;
  if coalesce(ubbw.cfg('checkin_anytime'), 'false') <> 'true' then
    if now() < s.starts_at - interval '30 minutes' then perform ubbw.fail('Check-in for “' || s.title || '” opens 30 minutes before it starts.'); end if;
    if now() > s.ends_at + interval '30 minutes' then perform ubbw.fail('Check-in for “' || s.title || '” has closed.'); end if;
  end if;
  -- 0147 (owner, 1 Dec): no location lock any more; the poster's signature and the time window are the check
  insert into ubbw.ledger (user_id, amount, kind, reason, ref) values (p.id, s.stars, 'event', s.title, s.id)
  on conflict do nothing returning amount into got;
  return ubbw.me_view(p.id) || jsonb_build_object('result', jsonb_build_object('session', s.id,
    'stars', coalesce(got, 0), 'already', got is null, 'full', got = 0, 'firstN', s.first_n));
end $function$;
