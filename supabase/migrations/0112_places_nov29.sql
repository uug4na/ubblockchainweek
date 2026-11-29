-- Places fixed (owner, 29 Nov):
--   · Roundtable #2 at СЗХ had no map pin → Засгийн газрын IV байр (OpenStreetMap: 47.918456, 106.912420, next to Монголбанк)
--   · TenGer TV is the pin the owner set on AMA 1 (47.91913, 106.92160); AMA 2 and the hackathon final had the agenda-sheet
--     pin ~990 m away (47.91292, 106.93106) → moved onto the owner's pin
--   · AMA 3–8 (1–3 Dec) are at Investor Nation, not TenGer TV. Its pin isn't known yet: the map and check-in for these six
--     wait until crew pin it in staff Posters (or it's set here when the owner sends the link)
--   · AMA 1–2 stay at TenGer TV; AMA 9–10 stay at Kryptos
update ubbw.sessions set lat = 47.918456, lng = 106.912420, place_acc = 15, placed_at = now(), placed_by = 'Agenda fix (29 Nov)'
where id = 'g1';

update ubbw.sessions set place_name = 'TenGer TV', lat = 47.91913, lng = 106.92160, place_acc = 15, placed_at = now(), placed_by = 'Agenda fix (29 Nov)'
where id in ('b2', 'e1');

update ubbw.sessions set place_name = 'Investor Nation', lat = null, lng = null, place_acc = null, placed_at = now(), placed_by = 'Agenda fix (29 Nov)'
where id in ('c4', 'e3', 'c6', 'c7', 'e5', 'e6');
