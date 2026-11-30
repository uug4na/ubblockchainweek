-- Owner, 30 Nov: Fri 4 Dec AMAs at Kryptos one after another: AMA 9 Ard 15:00, AMA Paycoin 15:30, AMA 10 idax 16:00 (30 min each).
-- Paycoin is new (f3 in src/data/schedule.ts): same place, stars and first_n as the other AMAs (AMA = 50★, first 30).
update ubbw.sessions set starts_at = '2026-12-04 15:00+08', ends_at = '2026-12-04 15:30+08' where id = 'f1';
update ubbw.sessions set starts_at = '2026-12-04 16:00+08', ends_at = '2026-12-04 16:30+08' where id = 'f2';
insert into ubbw.sessions (id, title, room, kind, starts_at, ends_at, stars, mode, place_name, lat, lng, placed_at, placed_by, first_n)
select 'f3', 'AMA 11: Paycoin', 'Kryptos restaurant', 'Talk', '2026-12-04 15:30+08', '2026-12-04 16:00+08', f1.stars, f1.mode, f1.place_name, f1.lat, f1.lng, now(), 'setup', f1.first_n
from ubbw.sessions f1 where f1.id = 'f1'
on conflict (id) do nothing;
