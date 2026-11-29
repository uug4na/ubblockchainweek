-- Owner, 29 Nov: people can't tell what to do on a social task. Each step can now list its actions
-- (like, comment, story); the Stars page shows them on the card. Additive: the app ignores it until updated.
alter table ubbw.tasks add column if not exists actions text[] not null default '{}'
  check (actions <@ array['like', 'comment', 'story']::text[]);

update ubbw.tasks set actions = '{like,comment,story}' where group_id like 'g-tngr-%';

-- app_task_groups as in 0110, plus each step's actions
create or replace function public.app_task_groups() returns jsonb
language sql stable security definer set search_path = ubbw, public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'title', g.title, 'titleMn', g.title_mn, 'note', g.note,
           'platform', g.platform, 'stars', g.stars,
           'steps', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'body', t.body, 'cta', t.cta,
                       'href', t.href, 'mn', t.mn, 'actions', to_jsonb(t.actions)) order by t.sort, t.id), '[]'::jsonb)
                     from ubbw.tasks t where t.group_id = g.id and t.active))
         order by g.sort, g.created_at), '[]'::jsonb)
  from ubbw.task_groups g
  where g.active and exists (select 1 from ubbw.tasks t where t.group_id = g.id and t.active)
$$;
