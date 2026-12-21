-- Owner, 21 Dec 2026: the event is over. Close ARDCoin claiming and turn off Earn, Games and Spend.
-- The master lock (config paused = true) is already on; these three switches let each area skip it (0121, 0123, 0126).
-- Setting them to false puts tasks, games, merch and the ARDCoin swap back behind the lock. Existing swaps stay as they are
-- (19 pending): the crew console can still export them and mark them sent. To reopen an area, set its switch back to 'true'.
insert into ubbw.config (key, value) values
  ('spend_open', 'false'),
  ('games_open', 'false'),
  ('tasks_open', 'false')
on conflict (key) do update set value = excluded.value;
