-- 0151: owner, 1 Dec: agenda places checked against the 29 Nov poster.
-- AMA 5–8 (2–3 Dec) are at TenGer TV, not Investor Nation: same place and pin as AMA 2 (b2).
update ubbw.sessions s set place_name = 'TenGer TV', lat = b.lat, lng = b.lng, place_acc = b.place_acc
from ubbw.sessions b where b.id = 'b2' and s.id in ('c6', 'c7', 'e5', 'e6');
-- Stipendium Hungaricum networking (3 Dec 19:00) is invite only ("Урилгаар · Kryptos"): no stars, same Kryptos name and pin as k3.
update ubbw.sessions s set place_name = 'Kryptos restaurant', lat = k.lat, lng = k.lng, place_acc = k.place_acc, stars = 0
from ubbw.sessions k where k.id = 'k3' and s.id = 'd5';
