-- Owner, 30 Nov: (1) add the Хөрөнгө оруулагч үндэстэн events (Sat 5 Dec, Blue Sky Tower) to the agenda.
-- Matches h1–h3 in src/data/schedule.ts. No stars (owner, 30 Nov). Pin: OpenStreetMap.
-- ends_at of h1 and h3 is not published: 3 hours, the same as sessionTime() in the app.
insert into ubbw.sessions (id, title, room, kind, starts_at, ends_at, stars, mode, place_name, lat, lng, placed_at, placed_by)
values
  ('h1', 'TenGer Demo Show: Хөрөнгө оруулагч үндэстэн',    'Blue Sky Tower', 'Talk',   '2026-12-05 11:00+08', '2026-12-05 14:00+08', 0, 'in_person', 'Blue Sky Tower', 47.9164897, 106.9186836, now(), 'setup'),
  ('h2', 'Шагнал гардуулах ёслол: UB Blockchain Week 2026', 'Blue Sky Tower', 'Social', '2026-12-05 14:00+08', '2026-12-05 14:30+08', 0, 'in_person', 'Blue Sky Tower', 47.9164897, 106.9186836, now(), 'setup'),
  ('h3', 'Launchpad Meetup Ulaanbaatar Volume 2',           'Blue Sky Tower', 'Social', '2026-12-05 15:00+08', '2026-12-05 18:00+08', 0, 'in_person', 'Blue Sky Tower', 47.9164897, 106.9186836, now(), 'setup')
on conflict (id) do nothing;

-- (2) the bookmark numbers are too big: every event shows a random number from 19 to 52.
-- Stored base = random target minus the real saves so far. No growth any more (0109); a tap still moves it by one,
-- up to 52, unless the real saves alone pass 52. Real saves (ubbw.saves) are untouched.
update ubbw.sessions s set save_boost = greatest(0, 19 + floor(random() * 34)::int - (select count(*)::int from ubbw.saves v where v.session_id = s.id));

create or replace function ubbw.save_shown(s ubbw.sessions, real_n bigint) returns int
language sql stable as $$
  select least(coalesce(real_n, 0) + s.save_boost, greatest(52, coalesce(real_n, 0)))::int
$$;
