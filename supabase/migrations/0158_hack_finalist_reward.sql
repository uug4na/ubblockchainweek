-- 0158: owner, 2 Dec: the 8 UB Hack finalist teams (0157, made_top20) get 150★ per member and a "Hackathon finalist"
-- achievement, the same way the research finalists did (0156). Stars once per person (ledger_one_reward on user + ref
-- 'hack-final'). badges() is copied from live (= 0156) plus 'hackFinal' (member of a team that made the final) and its 'at'.
-- Undo: delete from ubbw.ledger where kind = 'reward' and ref = 'hack-final'; restore badges() from 0156.

-- 1) 150★ to every member of a finalist team, once
insert into ubbw.ledger (user_id, amount, kind, reason, ref)
select m.user_id, 150, 'reward', 'Hackathon finalist: ' || left(coalesce(nullif(btrim(t.title), ''), t.name), 80), 'hack-final'
from ubbw.team_members m join ubbw.teams t on t.id = m.team_id
where t.made_top20
on conflict do nothing;

-- 2) the achievement flag
create or replace function ubbw.badges(p ubbw.profiles)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
AS $function$
  select jsonb_build_object(
    'speaker',     exists (select 1 from ubbw.speakers s where s.email = lower(p.email)),
    'crew',        exists (select 1 from ubbw.crew c where c.email = lower(p.email) and c.active),
    'hack',        (select t.stage from ubbw.team_members m join ubbw.teams t on t.id = m.team_id where m.user_id = p.id),
    'research',    exists (select 1 from ubbw.research r where lower(r.email) = lower(p.email)),
    'researchFinal', exists (select 1 from ubbw.research r where r.qualified_at is not null
                       and (r.user_id = p.id or exists (select 1 from ubbw.research_team_members m where m.team_id = r.team_id and m.user_id = p.id))),
    'hackFinal',   exists (select 1 from ubbw.team_members m join ubbw.teams t on t.id = m.team_id where m.user_id = p.id and t.made_top20),   -- 0158
    'events',      (select count(*)::int from ubbw.ledger l where l.user_id = p.id and l.kind = 'event'),
    'checkedIn',   p.verified_at is not null,
    'joined',      ubbw.ms(p.created_at),
    'online',      (select count(*)::int from ubbw.ledger l where l.user_id = p.id and l.kind = 'event' and l.reason like '%(online)'),
    'connections', (select count(*)::int from ubbw.connections c where c.a = p.id or c.b = p.id),
    'invited',     (select count(*)::int from ubbw.profiles x where x.referred_by = p.id and x.verified_at is not null),
    'berkh',       (select count(*)::int from ubbw.shagai_rolls r where r.user_id = p.id and r.combo = 'berkh'),
    'flipStreak',  (ubbw.flip_streak(p.id, 12) ->> 'best')::int,
    'flipWins',    (select count(*)::int from ubbw.flips f where f.user_id = p.id and f.won),   -- 0087: coin flips won in total
    'jackpot',     exists (select 1 from ubbw.scratch_tickets t where t.user_id = p.id and t.prize_id = 'jackpot' and t.revealed_at is not null),
    'oracle',      (select count(*)::int from ubbw.bets b join ubbw.markets m on m.id = b.market_id
                     where b.user_id = p.id and m.status = 'resolved' and b.option = m.winner),
    'quizWins',    (select count(*)::int from ubbw.quiz_solves q where q.user_id = p.id and q.rank = 1),
    'quizTop',     (select count(*)::int from ubbw.quiz_solves q where q.user_id = p.id and q.rank <= 10),   -- 0085: top 10 in a round
    'social',      (select (count(distinct x.task_id) = cardinality(ubbw.social_group()))::int from ubbw.submissions x
                     where x.user_id = p.id and x.status = 'approved' and x.task_id = any (ubbw.social_group())),   -- 0085: all social steps
    'tenger',      (select count(distinct l.ref)::int from ubbw.ledger l where l.user_id = p.id and l.kind = 'event' and l.ref in ('a2', 'c3', 'e2')),
    'devee',       (select coalesce(max(f.score), 0)::int from ubbw.flappy_runs f where f.user_id = p.id and f.ended_at is not null and not f.flagged),
    'deveeTotal',  (select coalesce(sum(f.score), 0)::int from ubbw.flappy_runs f where f.user_id = p.id and f.ended_at is not null and not f.flagged),   -- 0086: all runs added up
    'gamesPlayed', (select count(t)::int from ubbw.game_firsts(p.id) t),
    'gamePeak',    (select greatest(coalesce(max(x.run), 0), 0)::int from (select sum(l.amount) over (order by l.at, l.id) run
                     from ubbw.ledger l where l.user_id = p.id and l.kind = 'game') x),
    'quizRight',   (select count(*)::int from ubbw.quiz_solves q where q.user_id = p.id),
    'scratched',   (select count(*)::int from ubbw.scratch_tickets t where t.user_id = p.id and t.revealed_at is not null),
    -- 0072: workshops and AMAs attended, follow tasks and like & comment tasks approved, the 1,000-star bonus taken
    'workshops',   (select count(distinct l.ref)::int from ubbw.ledger l join ubbw.sessions s on s.id = l.ref
                     where l.user_id = p.id and l.kind = 'event' and s.kind = 'Workshop'),
    'amas',        (select count(distinct l.ref)::int from ubbw.ledger l join ubbw.sessions s on s.id = l.ref
                     where l.user_id = p.id and l.kind = 'event' and s.title like 'AMA %'),
    'follows',     (select count(*)::int from ubbw.submissions x where x.user_id = p.id and x.status = 'approved' and x.task_id like 'follow-%'),
    'engaged',     (select count(*)::int from ubbw.submissions x where x.user_id = p.id and x.status = 'approved' and x.task_id = 'like-comment'),
    'bonus',       exists (select 1 from ubbw.ledger l where l.user_id = p.id and l.kind = 'reward' and l.ref = 'all-achievements'),
    'at', jsonb_strip_nulls(jsonb_build_object(
      'speaker',     (select ubbw.ms(s.created_at) from ubbw.speakers s where s.email = lower(p.email)),
      'crew',        (select ubbw.ms(c.created_at) from ubbw.crew c where c.email = lower(p.email) and c.active),
      'hack',        (select ubbw.ms(m.joined_at) from ubbw.team_members m where m.user_id = p.id),
      'research',    (select ubbw.ms(min(r.created_at)) from ubbw.research r where lower(r.email) = lower(p.email)),
      'researchFinal', (select ubbw.ms(min(r.qualified_at)) from ubbw.research r where r.qualified_at is not null
                       and (r.user_id = p.id or exists (select 1 from ubbw.research_team_members m where m.team_id = r.team_id and m.user_id = p.id))),
      'hackFinal',   (select ubbw.ms(min(l.at)) from ubbw.ledger l where l.user_id = p.id and l.kind = 'reward' and l.ref = 'hack-final'),
      'events',      (select ubbw.ms(l.at) from ubbw.ledger l where l.user_id = p.id and l.kind = 'event' order by l.at offset 6 limit 1),
      'checkedIn',   ubbw.ms(p.verified_at),
      'online',      (select ubbw.ms(l.at) from ubbw.ledger l where l.user_id = p.id and l.kind = 'event' and l.reason like '%(online)' order by l.at offset 4 limit 1),
      'connections', (select ubbw.ms(c.created_at) from ubbw.connections c where c.a = p.id or c.b = p.id order by c.created_at offset 9 limit 1),
      'invited',     (select ubbw.ms(x.verified_at) from ubbw.profiles x where x.referred_by = p.id and x.verified_at is not null order by x.verified_at offset 4 limit 1),
      'berkh',       (select ubbw.ms(min(r.at)) from ubbw.shagai_rolls r where r.user_id = p.id and r.combo = 'berkh'),
      'flipStreak',  (ubbw.flip_streak(p.id, 12) ->> 'at')::bigint,
      'flipWins',    (select ubbw.ms(f.at) from ubbw.flips f where f.user_id = p.id and f.won order by f.at offset 7 limit 1),
      'oracle',      (select ubbw.ms(b.at) from ubbw.bets b join ubbw.markets m on m.id = b.market_id
                       where b.user_id = p.id and m.status = 'resolved' and b.option = m.winner order by b.at offset 9 limit 1),
      'quizWins',    (select ubbw.ms(q.at) from ubbw.quiz_solves q where q.user_id = p.id and q.rank = 1 order by q.at offset 4 limit 1),
      'quizTop',     (select ubbw.ms(q.at) from ubbw.quiz_solves q where q.user_id = p.id and q.rank <= 10 order by q.at offset 5 limit 1),
      'social',      (select case when count(distinct x.task_id) = cardinality(ubbw.social_group()) then ubbw.ms(max(x.reviewed_at)) end
                       from ubbw.submissions x where x.user_id = p.id and x.status = 'approved' and x.task_id = any (ubbw.social_group())),
      'devee',       (select ubbw.ms(min(f.ended_at)) from ubbw.flappy_runs f where f.user_id = p.id and f.ended_at is not null and not f.flagged and f.score >= 25),
      'deveeTotal',  (select ubbw.ms(x.ended_at) from (select f.ended_at, sum(f.score) over (order by f.ended_at, f.id) run from ubbw.flappy_runs f where f.user_id = p.id and f.ended_at is not null and not f.flagged) x where x.run >= 300 order by x.ended_at limit 1),
      'workshops',   (select ubbw.ms(x.at) from (select distinct on (l.ref) l.ref, l.at from ubbw.ledger l join ubbw.sessions s on s.id = l.ref
                       where l.user_id = p.id and l.kind = 'event' and s.kind = 'Workshop' order by l.ref, l.at) x
                       order by x.at offset least(2, (select count(*) from ubbw.sessions where kind = 'Workshop'))::int - 1 limit 1),
      'amas',        (select ubbw.ms(x.at) from (select distinct on (l.ref) l.ref, l.at from ubbw.ledger l join ubbw.sessions s on s.id = l.ref
                       where l.user_id = p.id and l.kind = 'event' and s.title like 'AMA %' order by l.ref, l.at) x order by x.at offset 1 limit 1),
      'follows',     (select ubbw.ms(x.reviewed_at) from ubbw.submissions x where x.user_id = p.id and x.status = 'approved' and x.task_id like 'follow-%' order by x.reviewed_at limit 1),
      'engaged',     (select ubbw.ms(min(x.reviewed_at)) from ubbw.submissions x where x.user_id = p.id and x.status = 'approved' and x.task_id = 'like-comment'),
      'bonus',       (select ubbw.ms(l.at) from ubbw.ledger l where l.user_id = p.id and l.kind = 'reward' and l.ref = 'all-achievements'))))
$function$;
