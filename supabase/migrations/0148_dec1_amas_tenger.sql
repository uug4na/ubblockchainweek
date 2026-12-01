-- 0148: owner, 1 Dec: today's AMAs (3: Nomad DAO, 4: E-Geree) are at TenGer TV, not Investor Nation.
-- Same place and pin as AMA 2 (b2) at TenGer TV.
update ubbw.sessions set place_name = 'TenGer TV', lat = 47.91913, lng = 106.9216, place_acc = 15
where id in ('c4', 'e3');
