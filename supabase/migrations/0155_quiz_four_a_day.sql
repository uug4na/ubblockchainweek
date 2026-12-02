-- 0155: owner, 2 Dec: "need to ask only 4 question in quiz a day". Was one question every 60 min (12 a day, 10:00–21:00).
-- Rounds line up on multiples of the round length from the Unix epoch (UTC), and Ulaanbaatar is UTC+8, so every 180 min
-- gives 11:00, 14:00, 17:00 and 20:00 inside quiz hours 10–22: four a day. Hours, entry, points and the 90 s window stay.
update ubbw.config set value = '180' where key = 'quiz_every_min';
