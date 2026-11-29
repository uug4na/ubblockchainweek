-- AMA posters pay 50★ (owner, 29 Nov; was 40). Still the first 30 people per AMA. Nothing else changes.
update ubbw.sessions set stars = 50 where title like 'AMA %';
