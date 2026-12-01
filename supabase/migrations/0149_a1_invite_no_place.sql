-- 0149: owner, 1 Dec: Roundtable #1 (a1) shows no place and is invite only (no stars), like k2/k3.
update ubbw.sessions set place_name = null, lat = null, lng = null, place_acc = null, stars = 0 where id = 'a1';
