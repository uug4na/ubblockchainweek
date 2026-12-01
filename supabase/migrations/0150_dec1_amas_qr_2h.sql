-- 0150: owner, 1 Dec ~17:00: the QR check-in window for today's last two AMAs (AMA 3 Nomad DAO, AMA 4 E-Geree) had passed;
-- give it 2 more hours. Check-in closes 30 min after ends_at, so 16:30 -> 18:30 moves the close from 17:00 to 19:00.
-- Only the database's ends_at moves (check-in uses it); the agenda keeps showing 15:30–16:30 from schedule.ts.
update ubbw.sessions set ends_at = '2026-12-01 18:30:00+08' where id in ('c4', 'e3') and ends_at = '2026-12-01 16:30:00+08';
