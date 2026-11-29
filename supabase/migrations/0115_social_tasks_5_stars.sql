-- Owner, 29 Nov: only the Ardcoin reward post pays 10★; the other five TenGer TV post tasks (0114) pay 5★.
update ubbw.task_groups set stars = case when id = 'g-tngr-reward' then 10 else 5 end
where id in ('g-tngr-hackathon', 'g-tngr-research', 'g-tngr-agenda', 'g-tngr-binance', 'g-tngr-reward', 'g-tngr-roundtable');
