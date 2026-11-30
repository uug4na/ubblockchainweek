-- Owner, 30 Nov: two events added to the agenda (k1, k2 in src/data/schedule.ts). No end time given: 3 hours, as sessionTime() in the app.
insert into ubbw.sessions (id, title, room, kind, starts_at, ends_at, stars, mode, place_name, lat, lng, placed_at, placed_by)
values
  ('k1', 'Дефакто ярилцлага: Монголбанкны Ерөнхийлөгч', '', 'Talk', '2026-12-02 22:40+08', '2026-12-03 01:40+08', 20, 'online', null, null, null, null, null),
  ('k2', 'Нетворкинг үдэш: ARDX & Danal', 'Kryptos restaurant', 'Social', '2026-12-04 19:00+08', '2026-12-04 22:00+08', 20, 'in_person', 'Kryptos restaurant', 47.9180021, 106.9200201, now(), 'setup')
on conflict (id) do nothing;
