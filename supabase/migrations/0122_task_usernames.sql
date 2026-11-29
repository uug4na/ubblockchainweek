-- Owner, 30 Nov: people see the tasks and their stars first and give a username last, when they send a screenshot for
-- review, on any social (not only Instagram). proof is "Instagram: name", "Facebook: name or link", "TikTok: name", "X: name".
-- No Instagram account has to be saved beforehand any more. An account still counts for one Passport only (0082), except
-- Facebook names, which many people share. An app that hasn't reloaded yet sends no proof: its saved Instagram is used.
create or replace function ubbw.social_key(proof text) returns text
language plpgsql immutable set search_path to 'ubbw', 'public', 'pg_temp' as $f$
declare m text[] := regexp_match(trim(coalesce(proof, '')), '^(Instagram|Facebook|TikTok|X):\s*(.+)$'); v text; link boolean;
begin
  if m is null then return null; end if;
  v := lower(trim(m[2]));
  link := v ~ '^(https?://)?([a-z0-9-]+\.)*[a-z0-9-]+\.com/';
  v := regexp_replace(v, '^(https?://)?([a-z0-9-]+\.)*[a-z0-9-]+\.com/', '');
  if v !~ '^profile\.php' then v := regexp_replace(v, '[/?#].*$', ''); end if;
  v := regexp_replace(v, '^@', '');
  if v = '' then return null; end if;
  if m[1] = 'Facebook' then
    -- share links and groups don't say who it is; plain Facebook names aren't unique
    return case when link and v not in ('share', 'groups', 'people') then 'facebook:' || v end;
  end if;
  return lower(m[1]) || ':' || v;
end $f$;
revoke all on function ubbw.social_key(text) from public, anon, authenticated;

do $mig$
declare d text := pg_get_functiondef('public.app_task(text, text, text)'::regprocedure);
        o text := $o$    if g.platform = 'Instagram' then
      if p.ig_handle is null then perform ubbw.fail('Add your Instagram username first.'); end if;
      pr := '@' || p.ig_handle;
    end if;$o$;
        n text := $n$    if pr = '' and p.ig_handle is not null then pr := 'Instagram: @' || p.ig_handle; end if;   -- 0122
    if pr = '' then perform ubbw.fail('Add your social username so the crew can check.'); end if;
    if pr !~ '^(Instagram|Facebook|TikTok|X):\s*\S' then perform ubbw.fail('Choose your social and write your username.'); end if;
    if pr ~ '^(Instagram|TikTok|X):' and coalesce(split_part(ubbw.social_key(pr), ':', 2), '') !~ '^[a-z0-9._-]{1,30}$' then
      perform ubbw.fail('Write your username without spaces, like @ubblockchainweek.');
    end if;
    if ubbw.social_key(pr) is not null then
      perform pg_advisory_xact_lock(hashtext('social:' || ubbw.social_key(pr)));
      if exists (select 1 from ubbw.submissions o where o.user_id <> p.id and o.status <> 'rejected' and ubbw.social_key(o.proof) = ubbw.social_key(pr))
         or exists (select 1 from ubbw.profiles o where o.id <> p.id and 'instagram:' || lower(o.ig_handle) = ubbw.social_key(pr)) then
        perform ubbw.fail('This account is already used by another Passport.');
      end if;
    end if;$n$;
begin
  d := replace(d, chr(13), '');
  o := replace(o, chr(13), '');
  if (length(d) - length(replace(d, o, ''))) / length(o) <> 1 then raise exception 'app_task changed: expected one Instagram block'; end if;
  execute replace(d, o, replace(n, chr(13), ''));
end $mig$;
