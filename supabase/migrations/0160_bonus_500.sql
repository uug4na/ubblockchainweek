-- 0160: owner, 4 Dec: 500★ each to three people (by sign-up email). Kind 'bonus' (a crew award), so the 3,000★ earning
-- cap (0089) doesn't cut it. Once per person (ref 'bonus-500-dec4').
-- Undo: delete from ubbw.ledger where kind = 'bonus' and ref = 'bonus-500-dec4';
insert into ubbw.ledger (user_id, amount, kind, reason, ref)
select p.id, 500, 'bonus', 'UB Blockchain Week bonus', 'bonus-500-dec4'
from ubbw.profiles p
where lower(p.email) in ('realzol1289@gmail.com', 'odkhuu.fx@gmail.com', 'consultingapartment@gmail.com')
  and not exists (select 1 from ubbw.ledger l where l.user_id = p.id and l.kind = 'bonus' and l.ref = 'bonus-500-dec4');
