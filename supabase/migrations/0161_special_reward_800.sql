-- 0161: owner, 4 Dec: a printed reward QR, "UBBW special reward", 800★, first 50 people, once each (RW-2CBAV2).
-- The crew console can't make it: rewards allow at most 500★ (table check + form), and the 1,000★ earning cap would
-- cut 800★ for almost everyone. So: the check goes up to 1,000★, and rewards marked `uncapped` are left out of the cap,
-- the same way hack-final / research-ok are (0099). Nothing existing changes (no reward is uncapped but this one).
-- Undo: update ubbw.rewards set active = false where id = 'RW-2CBAV2';

alter table ubbw.rewards drop constraint if exists rewards_stars_check;
alter table ubbw.rewards add constraint rewards_stars_check check (stars between 1 and 1000);
alter table ubbw.rewards add column if not exists uncapped boolean not null default false;

insert into ubbw.rewards (id, title, stars, max_claims, active, created_by, uncapped)
values ('RW-2CBAV2', 'UBBW special reward', 800, 50, true, 'owner (0161)', true)
on conflict (id) do nothing;

-- earned(): copied from live, plus uncapped rewards
create or replace function ubbw.earned(uid uuid) returns integer language sql stable as $$
  select coalesce(sum(l.amount), 0)::int from ubbw.ledger l
  where l.user_id = uid and l.kind not in ('bonus', 'redeem') and coalesce(l.ref, '') not in ('hack-final', 'research-ok')
    and not (l.kind = 'reward' and exists (select 1 from ubbw.rewards r where r.id = l.ref and r.uncapped))
$$;

-- star_cap(): copied from live, plus uncapped rewards pass whole
create or replace function ubbw.star_cap() returns trigger
language plpgsql security definer set search_path = ubbw, public, pg_temp as $$
declare cap int := coalesce(ubbw.cfg('star_cap'), '1000')::int; room int;
begin
  if new.amount <= 0 or new.kind in ('bonus', 'redeem') or coalesce(new.ref, '') in ('hack-final', 'research-ok') then return new; end if;
  if new.kind = 'reward' and exists (select 1 from ubbw.rewards r where r.id = new.ref and r.uncapped) then return new; end if;
  perform pg_advisory_xact_lock(hashtext('star_cap:' || new.user_id));
  room := cap - ubbw.earned(new.user_id);
  if room <= 0 then new.amount := 0;
  elsif new.amount > room then new.amount := room;
  end if;
  return new;
end $$;
