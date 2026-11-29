-- Agenda poster sent 29 Nov 19:34 (replaces UBBW-2026-Agenda-Final.jpg). Matches src/data/schedule.ts. Topics live in the app only.
-- AMA 9 and 10 start at 15:00 (were 15:30). Binance Tour #1: 19:20, МУИС Цахим номын сан, 303 тоот (owner, 29 Nov).
-- Stars, first_n, pins and AMA 3–8 places (Investor Nation, owner) are untouched.
update ubbw.sessions set title = 'Workshop #3: AI, крипто, арилжаа' where id = 'g4';
update ubbw.sessions set title = 'Roundtable #2: Виртуал хөрөнгийн үйлчилгээ үзүүлэгчдийн 2026 оны тайлан' where id = 'g1';
update ubbw.sessions set starts_at = '2026-12-04 15:00+08' where id in ('f1', 'f2');
update ubbw.sessions set starts_at = '2026-12-02 19:20+08', room = 'МУИС Цахим номын сан, 303 тоот', place_name = 'МУИС Цахим номын сан, 303 тоот' where id = 'g2';
