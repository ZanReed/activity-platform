-- =============================================================================
-- 0124_review_new_skills_uncapped.sql — a review fills never-practised skills
-- like any other (C-208, answering B-264; docs/design/review-period.md →
-- "As built — 0124, never-practised skills in a review"; design pass
-- "Yes to all" 2026-12-10)
-- -----------------------------------------------------------------------------
-- 0091's review_plan capped never-practised taught skills at the daily
-- block's mixed_new_skills_per_session (2), so a class with little daily
-- practice got a short review (6 of 33 items in B-264's walk-through). C-208:
--   1. In a review they fill like any other skill: at most
--      review_max_items_per_skill each, with the same gap and re-try rules.
--      The daily block (mixed_plan) keeps the cap of 2. No new registry key.
--   2. Order unchanged: never-practised, then due, then pulled-forward.
--   3. A never-practised item is a first retrieval, not a pulled-forward one:
--      it stays `early = false` (as 0091 already planned it), so mixed_steps
--      moves a right one to step 1 from today and leaves a wrong one at step
--      0; R1's one re-try is unchanged. No change to mixed_steps.
--   4. review_min_fill counts them: review_preview's `thin` and
--      start_mixed_session's `thin` both count review_plan's rows, so they
--      follow with no change of their own.
--
-- The one restated function is review_plan, with only the lines marked 0124
-- changed from 0091's definition, and the unused `v_new_cap` declaration
-- removed (identical to pg_get_functiondef on a local
-- stack at 0123). `create or replace` keeps 0091's grants (service_role only).
--
-- Personal data: none (how existing rows are planned; no column or table).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- review_plan (0091 §F; RV-4, RV-10; C-196 §§2–6, 8; C-208)
-- -----------------------------------------------------------------------------
-- One row per planned item, in serving order (seq = position). Keys are
-- taken in this order, at most `review_max_items_per_skill` items each:
--   due:    never-practised skills (0124: uncapped; C-208 — the daily
--           block's mixed_new_skills_per_session doesn't apply in a review),
--           then skills due today, then discrimination banks never practised
--           or due. None of these is early;
--   pulled: not-yet-due skills, then banks, by elapsed share (days since the
--           key was last practised, of any kind ÷ the current interval),
--           highest first. Never one already practised today. Marked early.
--           "Last practised", not "the schedule last moved": a right early
--           item leaves the schedule alone, so a schedule-dated share would
--           pull the same skill forward every day.
-- Pass 1 takes one item a key in that order, pass 2 a second, and so on.
-- Discrimination items are held to floor(share × N). With focus chains,
-- focus keys take at most floor(focus_share × N) and the rest fill from the
-- others. Then a greedy placement keeps each key's items gap apart, relaxing
-- to never adjacent, then to anything, when the pool is too small.
create or replace function review_plan(
  p_class_id uuid, p_student_id uuid, p_session_id uuid, p_today date,
  p_settings jsonb, p_items integer, p_zone text, p_focus_chains text[])
returns table (seq integer, kind text, bank_key text, owner_id uuid, item_id text, early boolean)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_intervals integer[] := array(select (jsonb_array_elements_text(p_settings->'mixed_step_intervals'))::integer);
  v_drop      integer := (p_settings->>'mixed_wrong_drop')::integer;
  v_per       integer := (p_settings->>'review_max_items_per_skill')::integer;
  v_disc_cap  integer := floor(p_items * (p_settings->>'review_max_discrimination_share')::numeric)::integer;
  v_focus_cap integer;
  v_focus     text[]  := coalesce(p_focus_chains, '{}');
  v_keys      jsonb;   -- [{kind, key, early, focus, items: [{owner_id, item_id}]}] in priority order
  v_sel       jsonb := '[]'::jsonb;   -- chosen items, priority order: {kind, key, early, owner_id, item_id, k}
  v_n         integer := 0;
  v_ndisc     integer := 0;
  v_nfocus    integer := 0;
  v_pass      integer;
  v_part      integer;
  v_k         jsonb;
  v_items     jsonb;
  v_out       jsonb := '[]'::jsonb;
  v_i         integer;
begin
  if p_items is null or p_items < 1 then
    return;
  end if;
  v_focus_cap := case when cardinality(v_focus) = 0 then p_items
                      else floor(p_items * (p_settings->>'review_focus_share')::numeric)::integer end;

  with taught as (
    select t.* from mixed_taught(p_class_id, p_student_id, p_zone) t
    where t.taught_day < p_today
  ),
  -- A taught skill is a FOCUS skill when one of its source activities sits in
  -- a ticked chain's folder ("NNN-chain.x.y/…", RV-10).
  focus_skills as (
    select distinct src.primary_skill as skill_id
    from class_activities ca
    join activities a   on a.id = ca.activity_id
    join activities src on src.id = coalesce(a.copied_from_activity_id, a.id)
    where ca.class_id = p_class_id and src.primary_skill is not null
      and cardinality(v_focus) > 0
      and regexp_replace(split_part(coalesce(src.source_path, ''), '/', 1), '^[0-9]+-', '') = any (v_focus)
  ),
  pool as (
    select t.skill_id, min(t.taught_day) as taught_day, min(t.chain_order) as chain_order,
           array_agg(distinct t.owner_id) as owners
    from taught t
    where exists (select 1 from practice_item p
                   where p.owner_id = t.owner_id and p.skill_id = t.skill_id
                     and p.role = 'skill' and p.status = 'ratified' and p.retired_at is null
                     and mixed_tier_ok(p.tier, p_student_id, p.skill_id))
    group by t.skill_id
  ),
  st as (select * from mixed_steps(p_class_id, p_student_id, v_intervals, v_drop)),
  sk as (
    select pool.*, st.step, st.last_day, st.due_on, st.last_any,
           (pool.skill_id in (select skill_id from focus_skills)) as focus
    from pool left join st on st.kind = 'skill' and st.bank_key = pool.skill_id
  ),
  disc as (
    select p.owner_id as owner, split_part(p.item_id, '#', 1) as stem, min(p.discriminates) as skills
    from practice_item p
    where p.role = 'discrimination' and p.status = 'ratified' and p.retired_at is null
      and exists (select 1 from taught t where t.owner_id = p.owner_id)
    group by p.owner_id, split_part(p.item_id, '#', 1)
  ),
  disc_ok as (
    select d.*, st.step, st.last_day, st.due_on, st.last_any,
           (cardinality(v_focus) > 0
            and d.skills <@ coalesce((select array_agg(skill_id) from focus_skills), '{}')) as focus
    from disc d
    left join st on st.kind = 'discrimination' and st.bank_key = d.stem
    -- C-148: every covered skill TAUGHT to this student.
    where (select coalesce(array_agg(distinct t.skill_id), '{}') from taught t) @> d.skills
  ),
  keyed as (
    -- due: new skills (0124: every one, C-208), then due skills
    select 'skill'::text as kind, x.skill_id as key, x.owners, false as early, x.focus,
           1 as tier, x.r::numeric as ord
    from (select y.*, row_number() over (order by (y.taught_day = y.latest) desc,
                                                  y.chain_order, y.taught_day, y.skill_id) as r
            from (select sk.*, max(sk.taught_day) over () as latest
                    from sk where sk.step is null) y) x
    union all
    select 'skill', sk.skill_id, sk.owners, false, sk.focus, 2,
           row_number() over (order by sk.step, sk.due_on, sk.chain_order, sk.skill_id)
    from sk where sk.step is not null and sk.due_on <= p_today and sk.last_any < p_today
    union all
    select 'discrimination', d.stem, array[d.owner], false, d.focus, 3,
           row_number() over (order by d.step nulls first, d.due_on, d.stem)
    from disc_ok d
    where d.step is null or (d.due_on <= p_today and d.last_any < p_today)
    union all
    -- pulled forward, by elapsed share
    select 'skill', sk.skill_id, sk.owners, true, sk.focus, 4,
           row_number() over (order by (p_today - sk.last_any)::numeric / v_intervals[sk.step + 1] desc,
                                       sk.chain_order, sk.skill_id)
    from sk where sk.step is not null and sk.due_on > p_today and sk.last_any < p_today
    union all
    select 'discrimination', d.stem, array[d.owner], true, d.focus, 5,
           row_number() over (order by (p_today - d.last_any)::numeric / v_intervals[d.step + 1] desc, d.stem)
    from disc_ok d
    where d.step is not null and d.due_on > p_today and d.last_any < p_today
  ),
  -- Each key's templates, in bank order starting after the last one served.
  last_seen as (
    select distinct on (si.kind, si.bank_key) si.kind, si.bank_key, si.owner_id, si.item_id
    from mixed_session_items si
    join mixed_sessions s on s.id = si.session_id
    where s.class_id = p_class_id and s.student_id = p_student_id
    order by si.kind, si.bank_key, s.started_at desc, si.position desc
  ),
  cand as (
    select k.kind, k.key, p.owner_id, p.item_id,
           row_number() over (
             partition by k.kind, k.key
             order by case when lp.item_id is null then 0
                           when (p.owner_id::text, p.position, p.item_id)
                                > (lp.owner_id::text, lp.position, lp.item_id) then 0
                           else 1 end,
                      p.owner_id::text, p.position, p.item_id) as r
    from keyed k
    join practice_item p
      on p.owner_id = any (k.owners) and p.status = 'ratified' and p.retired_at is null
     and ((k.kind = 'skill' and p.role = 'skill' and p.skill_id = k.key
           and mixed_tier_ok(p.tier, p_student_id, p.skill_id))
       or (k.kind = 'discrimination' and p.role = 'discrimination'
           and split_part(p.item_id, '#', 1) = k.key))
    left join last_seen l on l.kind = k.kind and l.bank_key = k.key
    left join practice_item lp on lp.owner_id = l.owner_id and lp.item_id = l.item_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'kind', k.kind, 'key', k.key, 'early', k.early, 'focus', k.focus,
           'items', (select jsonb_agg(jsonb_build_object('owner_id', c.owner_id, 'item_id', c.item_id)
                                      order by c.r)
                       from cand c where c.kind = k.kind and c.key = k.key))
         order by k.tier, k.ord), '[]'::jsonb)
    into v_keys
  from keyed k
  where exists (select 1 from cand c where c.kind = k.kind and c.key = k.key);

  -- Selection: focus part first (when any focus is ticked), then the rest;
  -- within a part, pass 1 = one item a key, pass 2 = a second, …
  -- Part 3 (focus only): when the other keys run out, focus keys fill what's
  -- left, so ticking every chain doesn't stop the session at 60%. The cap
  -- weights the session towards the test; it never leaves it short.
  for v_part in 1..3 loop
    continue when v_part <> 2 and cardinality(v_focus) = 0;
    for v_pass in 1..greatest(v_per, 1) loop
      for v_k in select e from jsonb_array_elements(v_keys) e loop
        exit when v_n >= p_items;
        continue when cardinality(v_focus) > 0 and (v_k->>'focus')::boolean <> (v_part <> 2);
        continue when v_part = 1 and v_nfocus >= v_focus_cap;
        -- Part 3 takes only items part 1 didn't (the same key's next pass).
        continue when v_part = 3 and exists (select 1 from jsonb_array_elements(v_sel) e
                                              where e->>'kind' = v_k->>'kind' and e->>'key' = v_k->>'key'
                                                and (e->>'k')::integer = v_pass);
        continue when v_k->>'kind' = 'discrimination' and v_ndisc >= v_disc_cap;
        v_items := v_k->'items';
        v_i := ((v_pass - 1) % jsonb_array_length(v_items));
        v_sel := v_sel || jsonb_build_array(jsonb_build_object(
                   'kind', v_k->>'kind', 'key', v_k->>'key', 'early', (v_k->>'early')::boolean,
                   'owner_id', v_items->v_i->>'owner_id', 'item_id', v_items->v_i->>'item_id',
                   'k', v_pass,
                   -- a per-session shuffle of first items; seconds follow in the same order
                   'h', md5(p_session_id::text || ':r:' || (v_k->>'kind') || ':' || (v_k->>'key'))));
        v_n := v_n + 1;
        if v_k->>'kind' = 'discrimination' then v_ndisc := v_ndisc + 1; end if;
        if v_part <> 2 then v_nfocus := v_nfocus + 1; end if;
      end loop;
    end loop;
  end loop;

  -- Placement: every key's first item before any key's second (pass order),
  -- repeating keys first within a pass, then a per-session shuffle. A key's
  -- items are then at least as many places apart as there are keys, which
  -- meets review_same_skill_min_gap whenever the pool has that many keys.
  -- With fewer it can't be met by any order, and this is as far apart as the
  -- pool allows: never adjacent unless the pool is a single key (C-196 §3's
  -- relaxation). verify-0091 B6 holds the order to that bound.
  select coalesce(jsonb_agg(x.e || jsonb_build_object('pos', x.pos) order by x.pos), '[]'::jsonb)
    into v_out
    from (select y.e, row_number() over (order by (y.e->>'k')::integer, y.c desc, y.e->>'h') as pos
            from (select e, count(*) over (partition by e->>'kind', e->>'key') as c
                    from jsonb_array_elements(v_sel) e) y) x;

  return query
    select (e->>'pos')::integer, e->>'kind', e->>'key', (e->>'owner_id')::uuid, e->>'item_id',
           (e->>'early')::boolean
      from jsonb_array_elements(v_out) e
     order by (e->>'pos')::integer;
end;
$$;

