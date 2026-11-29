-- Social tasks (owner, 29 Nov): six TenGer TV Instagram posts, one single task each (a group with one step, 0110),
-- 10★ each, paid when the crew approve the screenshot. The old 3-step Instagram group (follow · like & comment ·
-- story, 100★) is closed, not deleted: nobody had sent or been paid for it. Crew can reopen it in staff → Social tasks.
update ubbw.task_groups set active = false where id = 'instagram';

insert into ubbw.task_groups (id, title, platform, stars, sort, created_by)
select 'g-tngr-' || v.k, v.title, 'Instagram', 10, v.sort, 'setup'
from (values
  ('hackathon',  1, 'Real World Mining 2026 хакатон'),
  ('research',   2, 'Future of Money эрдэм шинжилгээний хурал'),
  ('agenda',     3, 'UB Blockchain Week 2026 хөтөлбөр'),
  ('binance',    4, 'Binance Academy University Tour'),
  ('reward',     5, 'Ардкойны урамшуулал'),
  ('roundtable', 6, 'Stablecoin: Future of Money дугуй ширээ')
) as v(k, sort, title)
on conflict (id) do nothing;

insert into ubbw.tasks (id, title, stars, verify, session_id, href, group_id, body, cta, sort, active)
select 'g-tngr-' || v.k || '-post', g.title, 0, 'review', null, v.href, g.id,
       'Постод лайк дарж, сэтгэгдэл бичээд дэлгэцийн зургаа илгээгээрэй.', 'Пост нээх', 1, true
from (values
  ('hackathon',  'https://www.instagram.com/p/DgOsj-0kX0U/'),
  ('research',   'https://www.instagram.com/p/Df2FKOin-CM/'),
  ('agenda',     'https://www.instagram.com/p/DgSGTwbH-Jj/?img_index=1'),
  ('binance',    'https://www.instagram.com/p/DgSXIIUxVqE/'),
  ('reward',     'https://www.instagram.com/p/DgSDP_KEfBb/'),
  ('roundtable', 'https://www.instagram.com/p/DgP3k_Qn7DM/')
) as v(k, href)
join ubbw.task_groups g on g.id = 'g-tngr-' || v.k
on conflict (id) do nothing;
