-- Owner, 2 Dec: MRA Awards 2026 (m1 in src/data/schedule.ts), the Mongolian Restaurant Association's awards ceremony,
-- Wed 2 Dec 19:00 (owner's time; mongolianrestaurants.mn gives none), Shangri-La Ulaanbaatar, Ballroom. No end time given:
-- 3 hours, as sessionTime() in the app. Invite only (paid guests, registration closed): no stars. New row only.
insert into ubbw.sessions (id, title, room, kind, starts_at, ends_at, stars, mode, place_name, lat, lng, placed_at, placed_by)
values
  ('m1', 'MRA Awards 2026', 'Шангри-Ла Улаанбаатар, Ballroom', 'Social', '2026-12-02 19:00+08', '2026-12-02 22:00+08', 0, 'in_person',
   'Shangri-La Ulaanbaatar', 47.9139, 106.9213, now(), 'setup')
on conflict (id) do nothing;
