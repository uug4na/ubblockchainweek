-- Custom social task groups (owner, 29 Nov: "in social posting section from staff replace it into custom social task
-- upload by group with custom point"). Crew make a group (e.g. "Follow our partner on Instagram"), add its steps (each
-- with a link and what to do), and set the group's stars. Attendees send a screenshot for every step; crew approve them
-- in Reviews as before; when the last step of a group is approved the person gets the group's stars once.
-- A single task (owner, 29 Nov) is a group with one step: it pays as soon as that step is approved.
-- The fixed Instagram group (0080/0084: follow · like & comment · story, 100★) becomes the first group, same task ids,
-- same 'social-group' ledger ref, so nothing already sent or paid changes. Nobody had submitted a social step yet.

create table if not exists ubbw.task_groups (
  id text primary key,
  title text not null check (length(title) between 1 and 80),
  title_mn text,                                   -- Mongolian copy for the seeded group; crew groups use title as-is
  note text not null default '' check (length(note) <= 300),
  platform text not null default 'Instagram' check (platform in ('Instagram', 'Facebook', 'Threads', 'X', 'Telegram', 'TikTok', 'YouTube', 'Other')),
  stars int not null check (stars between 0 and 500),
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  created_by text
);
alter table ubbw.task_groups enable row level security;
revoke all on ubbw.task_groups from public, anon, authenticated;

alter table ubbw.tasks add column if not exists group_id text references ubbw.task_groups(id);
alter table ubbw.tasks add column if not exists body text not null default '';
alter table ubbw.tasks add column if not exists cta text not null default '';
alter table ubbw.tasks add column if not exists mn jsonb;                  -- {title, body, cta} in Mongolian (seeded steps)
alter table ubbw.tasks add column if not exists sort int not null default 0;
alter table ubbw.tasks add column if not exists active boolean not null default true;
create index if not exists tasks_group_idx on ubbw.tasks (group_id);

insert into ubbw.task_groups (id, title, title_mn, platform, stars, sort, created_by)
values ('instagram', 'Instagram tasks', 'Instagram даалгавар', 'Instagram', coalesce(ubbw.cfg('social_group_stars'), '100')::int, 0, 'setup')
on conflict (id) do nothing;

update ubbw.tasks t set group_id = 'instagram', sort = v.sort, title = v.title, body = v.body, cta = v.cta, mn = v.mn::jsonb
from (values
  ('follow-instagram', 1, 'Follow', 'Follow @ubblockchainweek.', 'Open Instagram',
   '{"title":"Дагах","body":"@ubblockchainweek хуудсыг дагаарай.","cta":"Instagram нээх"}'),
  ('like-comment', 2, 'Like & comment', 'Like our UBBW reel and leave a comment.', 'Open the reel',
   '{"title":"Лайк дарж, сэтгэгдэл бичих","body":"UBBW-ийн Reel бичлэгт лайк дарж, сэтгэгдэл бичээрэй.","cta":"Reel нээх"}'),
  ('story-ubbw', 3, 'Share in your story', 'Share our UBBW reel in your story.', 'Open the reel',
   '{"title":"Story-доо хуваалцах","body":"UBBW-ийн Reel бичлэгийг Story-доо хуваалцаарай.","cta":"Reel нээх"}')
) as v(id, sort, title, body, cta, mn)
where t.id = v.id;

-- The steps that need the person's Instagram account: every live step of a live Instagram group.
create or replace function ubbw.social_group() returns text[] language sql stable as $$
  select coalesce(array_agg(t.id order by g.sort, t.sort), '{}')
  from ubbw.tasks t join ubbw.task_groups g on g.id = t.group_id
  where g.platform = 'Instagram' and g.active and t.active
$$;

-- The ledger ref a group pays under (the seeded Instagram group keeps its 0080 ref).
create or replace function ubbw.group_ref(gid text) returns text language sql immutable as $$
  select case when gid = 'instagram' then 'social-group' else 'group:' || gid end
$$;

-- Send a screenshot for a step: same as before, plus a group's step must be open, and Instagram groups use your account.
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

-- Approving the last open step of a group pays the group's stars once.
create or replace function public.staff_review(id uuid, approve boolean) returns jsonb
language plpgsql security definer set search_path = ubbw, public, pg_temp as $$
#variable_conflict use_column
declare c ubbw.crew := ubbw.require_crew('lead'); s ubbw.submissions; t ubbw.tasks; p ubbw.profiles; e ubbw.sessions; g ubbw.task_groups;
begin
  select * into s from ubbw.submissions where submissions.id = staff_review.id for update;
  if not found then perform ubbw.fail('Not found.'); end if;
  if s.status <> 'pending' then perform ubbw.fail('Already ' || s.status || ' by ' || coalesce(s.reviewed_by, 'someone') || '.'); end if;
  select * into t from ubbw.tasks where tasks.id = s.task_id;
  select * into p from ubbw.profiles where profiles.id = s.user_id;
  update ubbw.submissions set status = case when approve then 'approved' else 'rejected' end, reviewed_at = now(), reviewed_by = c.name where submissions.id = s.id;
  if approve then
    if t.session_id is not null then
      select * into e from ubbw.sessions where sessions.id = t.session_id;
      insert into ubbw.ledger (user_id, amount, kind, reason, ref, by, by_email)
      values (s.user_id, e.stars, 'event', e.title || ' (online)', e.id, c.name, c.email) on conflict do nothing;
    elsif t.stars > 0 then
      insert into ubbw.ledger (user_id, amount, kind, reason, ref, by, by_email) values (s.user_id, t.stars, 'task', t.title, t.id, c.name, c.email);
    end if;
    if t.group_id is not null then
      select * into g from ubbw.task_groups where task_groups.id = t.group_id;
      if g.stars > 0 and not exists (
        select 1 from ubbw.tasks x where x.group_id = g.id and x.active
          and not exists (select 1 from ubbw.submissions y where y.user_id = s.user_id and y.task_id = x.id and y.status = 'approved')) then
        insert into ubbw.ledger (user_id, amount, kind, reason, ref, by, by_email)
        values (s.user_id, g.stars, 'reward', case when g.id = 'instagram' then 'Social tasks: all done' else 'Social tasks: ' || g.title end,
                ubbw.group_ref(g.id), c.name, c.email)
        on conflict do nothing;
      end if;
    end if;
  end if;
  perform ubbw.log(c, 'review', case when approve then 'Approved' else 'Rejected' end || ' “' || t.title || '” for ' || p.name, p.pass_code);
  return jsonb_build_object('ok', true);
end $$;

-- Reviews show which group a step belongs to and what the group pays.
create or replace function public.staff_reviews() returns jsonb
language plpgsql security definer set search_path = ubbw, public, pg_temp as $$
declare c ubbw.crew := ubbw.require_crew('lead');
begin
  return jsonb_build_object(
    'pending', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'userId', p.pass_code, 'name', p.name, 'taskId', s.task_id,
        'title', t.title, 'stars', t.stars, 'live', t.session_id is not null, 'proof', s.proof, 'shot', s.shot, 'at', ubbw.ms(s.at),
        'group', g.title, 'groupStars', g.stars, 'platform', g.platform, 'href', nullif(t.href, ''),
        'groupSteps', (select count(*) from ubbw.tasks x where x.group_id = g.id and x.active)) order by s.at)
      from ubbw.submissions s join ubbw.profiles p on p.id = s.user_id join ubbw.tasks t on t.id = s.task_id
      left join ubbw.task_groups g on g.id = t.group_id where s.status = 'pending'), '[]'::jsonb),
    'reviewedToday', (select count(*) from ubbw.submissions where reviewed_at > now() - interval '1 day' and reviewed_by is distinct from 'auto'));
end $$;

-- What attendees see: open groups and their open steps.
create or replace function public.app_task_groups() returns jsonb
language sql stable security definer set search_path = ubbw, public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'title', g.title, 'titleMn', g.title_mn, 'note', g.note,
           'platform', g.platform, 'stars', g.stars,
           'steps', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'body', t.body, 'cta', t.cta,
                       'href', t.href, 'mn', t.mn) order by t.sort, t.id), '[]'::jsonb)
                     from ubbw.tasks t where t.group_id = g.id and t.active))
         order by g.sort, g.created_at), '[]'::jsonb)
  from ubbw.task_groups g
  where g.active and exists (select 1 from ubbw.tasks t where t.group_id = g.id and t.active)
$$;

-- Crew: every group with its steps and how far people got.
create or replace function public.staff_task_groups() returns jsonb
language plpgsql security definer set search_path = ubbw, public, pg_temp as $$
declare c ubbw.crew := ubbw.require_crew('lead');
begin
  return jsonb_build_object('cap', case when c.role = 'admin' then 500 else 100 end, 'groups', coalesce((
    select jsonb_agg(jsonb_build_object('id', g.id, 'title', g.title, 'note', g.note, 'platform', g.platform, 'stars', g.stars,
      'active', g.active, 'createdBy', g.created_by, 'createdAt', ubbw.ms(g.created_at),
      'done', (select count(*) from ubbw.ledger l where l.kind = 'reward' and l.ref = ubbw.group_ref(g.id)),
      'steps', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'body', t.body, 'cta', t.cta, 'href', t.href,
                  'pending', (select count(*) from ubbw.submissions x where x.task_id = t.id and x.status = 'pending'),
                  'approved', (select count(*) from ubbw.submissions x where x.task_id = t.id and x.status = 'approved'))
                  order by t.sort, t.id), '[]'::jsonb)
                from ubbw.tasks t where t.group_id = g.id and t.active))
      order by g.active desc, g.sort, g.created_at desc)
    from ubbw.task_groups g), '[]'::jsonb));
end $$;

-- Crew: create or edit a group with its steps, or open / close it.
--   payload: {id?, title, note, platform, stars, active, steps: [{id?, title, body, cta, href}]}
-- A step left out of the list is removed; if people already sent screenshots for it, it's closed instead.
create or replace function public.staff_task_group_save(payload jsonb) returns jsonb
language plpgsql security definer set search_path = ubbw, public, pg_temp as $$
declare c ubbw.crew := ubbw.require_crew('lead'); cap int := case when c.role = 'admin' then 500 else 100 end;
        gid text := nullif(trim(coalesce(payload->>'id', '')), ''); g ubbw.task_groups; isnew boolean;
        ttl text := left(trim(coalesce(payload->>'title', '')), 80); st int; keep text[] := '{}'; x jsonb; sid text; i int := 0;
        stitle text; shref text;
begin
  isnew := gid is null;
  if not isnew then
    select * into g from ubbw.task_groups where id = gid for update;
    if not found then perform ubbw.fail('No such group.'); end if;
  end if;
  -- open / close only
  if payload ? 'active' and not payload ? 'title' then
    if isnew then perform ubbw.fail('No such group.'); end if;
    update ubbw.task_groups set active = (payload->>'active')::boolean where id = gid;
    perform ubbw.log(c, 'tasks', case when (payload->>'active')::boolean then 'Opened' else 'Closed' end || ' task group “' || g.title || '”', gid);
    return public.staff_task_groups();
  end if;
  if ttl = '' then perform ubbw.fail('Give the group a name.'); end if;
  st := coalesce(nullif(payload->>'stars', '')::int, -1);
  if st < 1 or st > cap then perform ubbw.fail('Stars between 1 and ' || cap || '.'); end if;
  if jsonb_typeof(payload->'steps') <> 'array' or jsonb_array_length(payload->'steps') = 0 then perform ubbw.fail('Add at least one step.'); end if;
  if jsonb_array_length(payload->'steps') > 10 then perform ubbw.fail('Ten steps at most.'); end if;

  if isnew then
    gid := 'g-' || substr(md5(random()::text || clock_timestamp()::text), 1, 8);
    insert into ubbw.task_groups (id, title, note, platform, stars, active, sort, created_by)
    values (gid, ttl, left(trim(coalesce(payload->>'note', '')), 300), coalesce(nullif(payload->>'platform', ''), 'Instagram'), st,
            coalesce((payload->>'active')::boolean, true), (select coalesce(max(sort), 0) + 1 from ubbw.task_groups), c.name);
  else
    update ubbw.task_groups set title = ttl, note = left(trim(coalesce(payload->>'note', '')), 300),
      platform = coalesce(nullif(payload->>'platform', ''), platform), stars = st,
      active = coalesce((payload->>'active')::boolean, active),
      title_mn = case when ttl = title then title_mn end           -- a renamed seeded group drops its old Mongolian title
    where id = gid;
  end if;

  for x in select * from jsonb_array_elements(payload->'steps') loop
    i := i + 1;
    stitle := left(trim(coalesce(x->>'title', '')), 80);
    shref := trim(coalesce(x->>'href', ''));
    if stitle = '' then perform ubbw.fail('Step ' || i || ' needs a name.'); end if;
    if shref !~* '^https://[^\s]+$' then perform ubbw.fail('Step ' || i || ': the link must start with https://'); end if;
    sid := nullif(trim(coalesce(x->>'id', '')), '');
    if sid is not null and not exists (select 1 from ubbw.tasks where id = sid and group_id = gid) then sid := null; end if;
    if sid is null then
      sid := gid || '-' || substr(md5(random()::text || clock_timestamp()::text || i), 1, 6);
      insert into ubbw.tasks (id, title, stars, verify, session_id, href, group_id, body, cta, sort, active)
      values (sid, stitle, 0, 'review', null, shref, gid, left(trim(coalesce(x->>'body', '')), 300),
              left(coalesce(nullif(trim(x->>'cta'), ''), 'Open'), 40), i, true);
    else
      update ubbw.tasks set title = stitle, href = shref, body = left(trim(coalesce(x->>'body', '')), 300),
        cta = left(coalesce(nullif(trim(x->>'cta'), ''), 'Open'), 40), sort = i, active = true,
        mn = case when title = stitle and body = left(trim(coalesce(x->>'body', '')), 300) then mn end   -- edited copy drops the old Mongolian
      where id = sid;
    end if;
    keep := keep || sid;
  end loop;

  -- steps no longer listed: closed if anyone sent a screenshot, otherwise removed
  update ubbw.tasks t set active = false where t.group_id = gid and not (t.id = any (keep))
    and exists (select 1 from ubbw.submissions s where s.task_id = t.id);
  delete from ubbw.tasks t where t.group_id = gid and not (t.id = any (keep))
    and not exists (select 1 from ubbw.submissions s where s.task_id = t.id);

  perform ubbw.log(c, 'tasks', case when isnew then 'Created' else 'Edited' end || ' task group “' || ttl || '” · ' || st || '★ · ' || i || ' steps', gid);
  return public.staff_task_groups();
end $$;

-- Star stats: crew-made groups show as "Social tasks".
create or replace function ubbw.star_source(kind text, ref text, amount int, reason text) returns text
language sql immutable as $$
  select case
    when ref = 'hack-final' then 'Hackathon final'
    when ref = 'research-ok' then 'Research'
    when kind = 'desk' then 'Registration'
    when kind = 'event' then case when reason like '%(online)' then 'Online sessions' else 'Session posters' end
    when kind = 'task' then 'Tasks'
    when kind = 'reward' then case when ref = 'social-group' then 'Instagram tasks' when ref like 'group:%' then 'Social tasks' else 'Reward codes' end
    when kind = 'referral' then 'Referrals'
    when kind = 'bonus' then 'Crew awards'
    when kind = 'redeem' then case when amount > 0 then 'Refunds' when ref like 'AC-%' then 'ARDCoin' else 'Merch' end
    when kind = 'game' then case
      when ref like 'flip%' then 'Coin flip'
      when ref like 'shagai%' then 'Shagai'
      when ref like 'scratch%' then 'Scratch'
      when ref like 'devee%' then 'Devee'
      when ref like 'quiz%' then 'Quiz Rush'
      when ref like 'bet:%' or ref like 'win:%' or ref like 'refund:%' then 'Predictions'
      when ref like 'meet%' then 'Proof of Meet'
      else 'Games' end
    else 'Other' end
$$;

revoke all on function public.app_task_groups(), public.staff_task_groups(), public.staff_task_group_save(jsonb) from public, anon;
grant execute on function public.app_task_groups() to anon, authenticated;
grant execute on function public.staff_task_groups(), public.staff_task_group_save(jsonb) to authenticated;
