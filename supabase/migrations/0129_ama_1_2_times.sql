-- Owner, 30 Nov: AMA 1 and AMA 2 had the same time. AMA 1 14:30-15:30, AMA 2 15:30-16:30 (Ulaanbaatar).
update ubbw.sessions set starts_at = '2026-11-30 14:30+08', ends_at = '2026-11-30 15:30+08' where id = 'a3';
update ubbw.sessions set starts_at = '2026-11-30 15:30+08', ends_at = '2026-11-30 16:30+08' where id = 'b2';
