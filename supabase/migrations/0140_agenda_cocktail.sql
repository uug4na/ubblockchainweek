-- Owner, 30 Nov: UBX cocktail reception for the SGX delegation (k3 in src/data/schedule.ts), Tue 1 Dec 18:30 onwards,
-- Kryptos restaurant, Central Tower 17th floor, invite only. No end time given: 3 hours, as sessionTime() in the app.
-- Invite only: no stars (owner, 30 Nov). Pin = Kryptos restaurant, as k2 / AMA 9–10.
insert into ubbw.sessions (id, title, room, kind, starts_at, ends_at, stars, mode, place_name, lat, lng, placed_at, placed_by)
values
  ('k3', 'Cocktail Reception: Singapore Exchange (SGX) delegation', 'Kryptos restaurant, Central Tower 17 давхар', 'Social', '2026-12-01 18:30+08', '2026-12-01 21:30+08', 0, 'in_person', 'Kryptos restaurant', 47.9180021, 106.9200201, now(), 'setup')
on conflict (id) do nothing;
