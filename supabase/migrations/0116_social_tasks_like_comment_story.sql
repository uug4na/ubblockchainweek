-- Owner, 29 Nov: the six TenGer TV post tasks (0114) ask for like, comment and story.
-- One screenshot per task: the story; crew check the like and comment on the post with the linked Instagram account.
update ubbw.tasks set body = 'Постод лайк дарж, сэтгэгдэл бичээд Story-доо хуваалцаарай. Story-ийнхоо дэлгэцийн зургийг илгээнэ үү.'
where id in ('g-tngr-hackathon-post', 'g-tngr-research-post', 'g-tngr-agenda-post', 'g-tngr-binance-post', 'g-tngr-reward-post', 'g-tngr-roundtable-post');
