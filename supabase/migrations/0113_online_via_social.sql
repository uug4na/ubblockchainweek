-- Online events pay through social tasks (owner, 29 Nov: "online events will be shared via social task").
-- The old path (crew paste the live link in Posters → attendees send a screenshot under Stars → Watch online, 20★) is off:
-- no watch tasks are listed and none are accepted, unless config watch_online is turned back on. Crew make a Social task
-- (staff → Social tasks) for each online event with the stars they want instead.
insert into ubbw.config (key, value) values ('watch_online', 'false') on conflict (key) do update set value = excluded.value;

create or replace function public.app_watch_tasks() returns jsonb
language sql stable security definer set search_path = ubbw, public, pg_temp as $$
  select case when coalesce(ubbw.cfg('watch_online'), 'false') <> 'true' then '[]'::jsonb else coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'sessionId', s.id, 'title', t.title, 'stars', t.stars, 'url', s.live_url,
      'startsAt', ubbw.ms(s.starts_at), 'endsAt', ubbw.ms(s.ends_at),
      'open', coalesce(ubbw.cfg('checkin_anytime'), 'false') = 'true' or now() between s.starts_at - interval '15 minutes' and s.ends_at + interval '6 hours')
    order by s.starts_at), '[]'::jsonb) end
  from ubbw.tasks t join ubbw.sessions s on s.id = t.session_id
  where s.live_url is not null
$$;

-- app_task as in 0110, plus: a live-event screenshot is refused while watch_online is off
create or replace function public.app_task(task_id text, proof text, shot text) returns jsonb
language plpgsql security definer set search_path = ubbw, public, pg_temp as $$
#variable_conflict use_column
declare p ubbw.profiles := ubbw.me_or_fail(); t ubbw.tasks; g ubbw.task_groups; s ubbw.sessions; prev ubbw.submissions;
        pr text := left(trim(coalesce(proof, '')), 200); sh text := trim(coalesce(shot, ''));
begin
  perform ubbw.require_unpaused();
  select * into t from ubbw.tasks where id = task_id;
  if not found then perform ubbw.fail('Unknown task.'); end if;
  if t.group_id is not null then
    select * into g from ubbw.task_groups where id = t.group_id;
    if not g.active or not t.active then perform ubbw.fail('This task is closed.'); end if;
    if g.platform = 'Instagram' then
      if p.ig_handle is null then perform ubbw.fail('Add your Instagram username first.'); end if;
      pr := '@' || p.ig_handle;
    end if;
  end if;
  if t.session_id is not null then
    -- 0113: online events pay through social tasks now; the live-link screenshot path is off unless watch_online is on
    if coalesce(ubbw.cfg('watch_online'), 'false') <> 'true' then perform ubbw.fail('Online events earn stars through Social tasks now. Open Stars to find them.'); end if;
    select * into s from ubbw.sessions where id = t.session_id;
    if s.live_url is null then perform ubbw.fail('This live isn''t on any more.'); end if;
    if coalesce(ubbw.cfg('checkin_anytime'), 'false') <> 'true' then
      if now() < s.starts_at - interval '15 minutes' then perform ubbw.fail('“' || s.title || '” hasn''t started yet. Send your screenshot while it''s live.'); end if;
      if now() > s.ends_at + interval '6 hours' then perform ubbw.fail('“' || s.title || '” has ended.'); end if;
    end if;
    if exists (select 1 from ubbw.ledger l where l.user_id = p.id and l.kind = 'event' and l.ref = s.id) then
      perform ubbw.fail('You''re already checked in to “' || s.title || '”.');
    end if;
  end if;
  if sh = '' or split_part(sh, '/', 1) <> p.id::text
     or not exists (select 1 from storage.objects o where o.bucket_id = 'task-proofs' and o.name = sh) then
    perform ubbw.fail('Add a screenshot so the crew can check.');
  end if;
  select * into prev from ubbw.submissions where user_id = p.id and submissions.task_id = t.id for update;
  if found and prev.status <> 'rejected' then
    perform ubbw.fail(case when prev.status = 'pending' then 'Already waiting for review.' else 'Already done.' end);
  end if;
  insert into ubbw.submissions (user_id, task_id, proof, shot, status, at, reviewed_at, reviewed_by)
  values (p.id, t.id, pr, sh, 'pending', now(), null, null)
  on conflict (user_id, task_id) do update
    set proof = excluded.proof, shot = excluded.shot, status = 'pending', at = now(), reviewed_at = null, reviewed_by = null;
  return ubbw.me_view(p.id);
end $$;
