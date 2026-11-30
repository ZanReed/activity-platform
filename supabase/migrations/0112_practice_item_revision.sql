-- =============================================================================
-- 0112_practice_item_revision.sql — store each served practice question once
-- (code review 2026-11-26, docs/reviews/2026-11-26-code-review.md D4)
-- -----------------------------------------------------------------------------
-- Before this, every served slot copied its bank item's whole document into
-- mixed_session_items.document or dol_practice_items.document: measured on
-- the local stack (6,000 serves, the 22 ratified templates), 2,170 B a row,
-- of which 1,826 B (84%) was the copy, and 6,000 rows held 22 distinct
-- documents. The copy existed because sync_practice_items overwrites
-- practice_item IN PLACE, so a served row's copy was the only surviving copy
-- of the revision it was served.
--
--   §A  practice_item_revision: one row per (owner, item, fingerprint) — the
--       document as it stood at that fingerprint. Curriculum content (answer-
--       key class), NO student data. No link to users, by the author's
--       ruling (2026-11-30, D4 decision 4): a deleted bank owner's served
--       rows keep their snapshot, as they did with the copy.
--   §B  A trigger on practice_item records each revision on insert and on a
--       fingerprint change (first document wins: the fingerprint covers
--       everything a student sees or is graded on, so two documents under one
--       fingerprint differ only in minted ids, and served rows must keep the
--       ids they were served with). Every writer of practice_item — the
--       importer's sync_practice_items and the verify fixtures — is covered
--       without being restated.
--   §C  Backfill: served documents FIRST (they fix the ids a served row was
--       answered against), then every current practice_item. The migration
--       REFUSES if a served row's document differs from its revision's.
--   §D  Both item tables reference the revision (on delete RESTRICT: nothing
--       can remove a revision a served row needs) and drop `document`.
--   §E  The three serve-time writers, copied from their latest definitions
--       (start_mixed_session, record_mixed_attempt: 0091; start_dol_practice:
--       0077) with ONLY the document column and its value removed from their
--       inserts. check-activity reads the document through the reference
--       (`...practice_item_revision(document)`, one PostgREST spread embed),
--       so the grader's row shape is unchanged.
--   §F  purge_soft_deleted v8: 0066's body plus step 8, a counted removal of
--       revisions whose item no longer exists (its owner's account was
--       purged; practice_item cascades from users) once no served row needs
--       them. A live item's revisions are never removed (D4 decision 3: they
--       are bank-sized).
--
-- The snapshot guarantee is unchanged: for as long as a served row exists,
-- the student is shown and graded on the document as it was served — on
-- resume, on a replayed slot, and after a re-import or retirement
-- mid-session. Teachers never read the document.
--
-- No index on the item tables' (owner_id, item_id, fingerprint): a revision
-- is deleted only by §F's nightly step and only after its owner is purged,
-- and an index would cost ~110 B per served row (a third of what is left).
-- If the advisor's unindexed-FK list is ever worked to zero, this is the
-- one to rule on, not to index silently.
--
-- Personal data: none added. practice_item_revision holds bank content keyed
-- by the bank owner's id (as practice_item does). The data map and the
-- retention policy record the column move in the same commit.
-- =============================================================================

-- §A --------------------------------------------------------------------------
create table practice_item_revision (
  owner_id     uuid not null,
  item_id      text not null check (length(item_id) <= 200),
  fingerprint  text not null check (fingerprint ~ '^[0-9a-f]{64}$'),
  document     jsonb not null check (jsonb_typeof(document) = 'object'),
  recorded_at  timestamptz not null default now(),
  primary key (owner_id, item_id, fingerprint)
);

comment on table practice_item_revision is
  'Each practice-bank item''s document at each fingerprint it has had (0112, review D4): what a served slot in mixed_session_items or dol_practice_items shows and is graded on. Curriculum content, ANSWER-KEY CLASS, no student data. Written only by the practice_item trigger; read by the check function''s service role. Removed only by purge_soft_deleted, after the item itself is gone and no served row needs it.';

alter table practice_item_revision enable row level security;
alter table practice_item_revision force row level security;
-- NO policies: no client role reads it (the item tables' posture).
revoke all on table practice_item_revision from anon, authenticated;
grant select on table practice_item_revision to service_role;

-- §B --------------------------------------------------------------------------
create or replace function practice_item_record_revision()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into practice_item_revision (owner_id, item_id, fingerprint, document)
  values (new.owner_id, new.item_id, new.fingerprint, new.document)
  on conflict (owner_id, item_id, fingerprint) do nothing;
  return null;
end;
$$;
revoke execute on function practice_item_record_revision() from public, anon, authenticated;

create trigger practice_item_record_revision
  after insert or update of fingerprint on practice_item
  for each row execute function practice_item_record_revision();

-- §C --------------------------------------------------------------------------
insert into practice_item_revision (owner_id, item_id, fingerprint, document)
select distinct on (owner_id, item_id, fingerprint) owner_id, item_id, fingerprint, document
  from (select owner_id, item_id, fingerprint, document from mixed_session_items
        union all
        select owner_id, item_id, fingerprint, document from dol_practice_items) s
 order by owner_id, item_id, fingerprint
on conflict do nothing;
insert into practice_item_revision (owner_id, item_id, fingerprint, document)
select owner_id, item_id, fingerprint, document from practice_item
on conflict do nothing;

do $$
declare
  v_bad integer;
begin
  select count(*) into v_bad
    from (select owner_id, item_id, fingerprint, document from mixed_session_items
          union all
          select owner_id, item_id, fingerprint, document from dol_practice_items) s
    join practice_item_revision r using (owner_id, item_id, fingerprint)
   where r.document is distinct from s.document;
  if v_bad > 0 then
    raise exception '0112: % served row(s) were served a different document under the same fingerprint; resolve before dropping the copies', v_bad;
  end if;
end;
$$;

-- §D --------------------------------------------------------------------------
alter table mixed_session_items
  add constraint mixed_session_items_revision_fkey
  foreign key (owner_id, item_id, fingerprint)
  references practice_item_revision (owner_id, item_id, fingerprint) on delete restrict;
alter table dol_practice_items
  add constraint dol_practice_items_revision_fkey
  foreign key (owner_id, item_id, fingerprint)
  references practice_item_revision (owner_id, item_id, fingerprint) on delete restrict;

alter table mixed_session_items drop column document;
alter table dol_practice_items drop column document;

comment on table mixed_session_items is
  'The planned items of a mixed session, SNAPSHOTTED at start (0066, ER-4): bank item id, fingerprint, value-table row and its row values. The document served is the practice_item_revision row the (owner_id, item_id, fingerprint) key names (0112). ANSWER-KEY CLASS: no client read path; read by the RPCs and the check function''s service role. Removed with its session''s attempts.';
comment on table dol_practice_items is
  'The 4 bank items a targeted practice serves, SNAPSHOTTED at start (0072, mixed practice ER-4); the document served is the practice_item_revision row its key names (0112). ANSWER-KEY CLASS: no client read path.';

-- §E --------------------------------------------------------------------------
-- start_mixed_session v4: 0091's body, the document no longer copied.
create or replace function start_mixed_session(p_class_id uuid, p_start boolean default false)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_class  classes%rowtype;
  v_basis  record;
  v_zone   text;
  v_today  date;
  v_count  integer;
  v_open   uuid;
  v_items  integer;
  v_id     uuid := gen_random_uuid();
  v_n      integer;
  v_common jsonb;
  v_plan   jsonb;
  v_rev    class_period_reviews%rowtype;
  v_review boolean := false;
  v_reviewed boolean;
begin
  select * into v_class from classes where id = p_class_id and deleted_at is null;
  if v_uid is null or v_class.id is null or v_class.mixed_on_at is null
     or not exists (select 1 from users u where u.id = v_uid and u.deleted_at is null
                                              and u.role not in ('teacher', 'admin'))
     or not exists (select 1 from class_members m
                     where m.class_id = v_class.id and m.student_id = v_uid
                       and m.removed_at is null) then
    raise exception 'Not available' using errcode = '42501';
  end if;
  select * into v_basis from mixed_basis(v_class.id);
  if v_basis.reason is not null then
    raise exception 'Not available' using errcode = '42501';
  end if;

  v_zone  := fact_class_zone(v_class.id);
  v_today := (now() at time zone v_zone)::date;
  v_items := coalesce(v_class.mixed_items_per_session,
                      (v_basis.settings->>'mixed_items_per_session')::integer);

  select * into v_rev from class_period_reviews where class_id = v_class.id and on_date = v_today;
  if v_rev.class_id is not null and v_basis.settings ? 'review_items_max' then
    v_review := true;
    v_items := review_items_for(v_class.id, v_basis.settings, v_rev.is_double);
  end if;

  -- A review counts as done only when every planned item was answered: a
  -- student who stops early can come back to it (the next start plans the
  -- rest, never re-serving a skill practised today).
  select count(*), (array_agg(s.id order by s.ordinal desc) filter (where s.finished_at is null))[1],
         coalesce(bool_or(s.review and s.finished_at is not null
                          and (select count(*) from mixed_attempts a
                                where a.session_id = s.id and not a.retry) >= s.planned), false)
    into v_count, v_open, v_reviewed
    from mixed_sessions s
   where s.class_id = v_class.id and s.student_id = v_uid and s.practice_day = v_today;
  -- Resuming reports the open session's own kind (and size).
  if v_open is not null then
    select s.review into v_review from mixed_sessions s where s.id = v_open;
    if not v_review then
      v_items := coalesce(v_class.mixed_items_per_session,
                          (v_basis.settings->>'mixed_items_per_session')::integer);
    end if;
  end if;
  v_common := jsonb_build_object('done_today', v_count - (v_open is not null)::integer,
                                 'graded', v_class.mixed_graded,
                                 'items_per_session', v_items,
                                 'review', v_review and not v_reviewed);
  if v_review and not v_reviewed then
    v_common := v_common || jsonb_build_object('capacity', v_items);
  end if;

  if v_open is not null then
    return v_common || jsonb_build_object('state', 'resume', 'session', mixed_session_payload(v_open));
  end if;
  if v_reviewed then
    return v_common || jsonb_build_object('state', 'done_today');
  end if;

  if not exists (
       select 1 from mixed_taught(v_class.id, v_uid, v_zone) t
        where t.taught_day < v_today
          and exists (select 1 from practice_item p
                       where p.owner_id = t.owner_id and p.skill_id = t.skill_id
                         and p.role = 'skill' and p.status = 'ratified' and p.retired_at is null)) then
    return v_common || jsonb_build_object('state', 'nothing_taught');
  end if;

  if v_review then
    select coalesce(jsonb_agg(to_jsonb(p) order by p.seq), '[]'::jsonb) into v_plan
      from review_plan(v_class.id, v_uid, v_id, v_today, v_basis.settings, v_items,
                       v_zone, v_rev.focus_chains) p;
  else
    select coalesce(jsonb_agg(to_jsonb(p) order by p.seq), '[]'::jsonb) into v_plan
      from mixed_plan(v_class.id, v_uid, v_id, v_today, v_count + 1,
                      v_basis.settings, v_items, v_zone) p;
  end if;
  v_n := jsonb_array_length(v_plan);
  if v_review then
    v_common := v_common || jsonb_build_object(
      'thin', v_n < ceil(v_items * (v_basis.settings->>'review_min_fill')::numeric));
  end if;

  if v_n = 0 then
    return v_common || jsonb_build_object(
      'state', case when v_count > 0 then 'done_today' else 'nothing_due' end);
  end if;
  if not coalesce(p_start, false) then
    return v_common || jsonb_build_object('state', 'ready', 'planned', v_n);
  end if;

  begin
    insert into mixed_sessions (id, class_id, student_id, practice_day, ordinal, revision,
                                graded, planned, keep_until, review)
    values (v_id, v_class.id, v_uid, v_today, v_count + 1, v_basis.revision,
            v_class.mixed_graded, v_n,
            least(v_class.school_year_ends_on + 30, current_date + 400), v_review);
  exception when unique_violation then
    select id into v_open from mixed_sessions
     where class_id = v_class.id and student_id = v_uid and practice_day = v_today
       and finished_at is null
     order by ordinal desc limit 1;
    return v_common || jsonb_build_object('state', 'resume', 'session', mixed_session_payload(v_open));
  end;

  -- ER-4: snapshot every planned item now. A review salts the row with the
  -- seq, so a skill's second item on a one-template bank gets another row.
  insert into mixed_session_items (session_id, seq, student_id, kind, bank_key, owner_id,
                                   item_id, fingerprint, row_index, row_values, early,
                                   position)
  select v_id, t.seq, v_uid, t.kind, t.bank_key, p.owner_id, p.item_id, p.fingerprint,
         r.idx,
         coalesce((select jsonb_object_agg(c.name, (p.value_table->'rows'->r.idx)->((c.i - 1)::int))
                     from jsonb_array_elements_text(p.value_table->'columns') with ordinality c(name, i)),
                  '{}'::jsonb),
         t.early, t.seq
  from jsonb_to_recordset(v_plan) as t(seq integer, kind text, bank_key text,
                                       owner_id uuid, item_id text, early boolean)
  join practice_item p on p.owner_id = t.owner_id and p.item_id = t.item_id
  cross join lateral (select mixed_row_index(v_id,
                                             case when v_review then p.item_id || ':' || t.seq
                                                  else p.item_id end,
                                             jsonb_array_length(p.value_table->'rows')) as idx) r;

  return v_common || jsonb_build_object('state', 'started', 'session', mixed_session_payload(v_id));
end;
$$;

-- record_mixed_attempt v4: 0091's body, the re-try's document no longer copied.
create or replace function record_mixed_attempt(
  p_student_id uuid, p_session_id uuid, p_seq integer, p_correct boolean,
  p_skipped boolean, p_responses jsonb, p_verdicts jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_s     mixed_sessions%rowtype;
  v_i     mixed_session_items%rowtype;
  v_a     mixed_attempts%rowtype;
  v_new   boolean := false;
  v_set   jsonb;
  v_retry integer;
  v_pos   numeric;
  v_next  record;
begin
  select * into v_s from mixed_sessions where id = p_session_id for update;
  select * into v_i from mixed_session_items where session_id = p_session_id and seq = p_seq;
  if v_s.id is null or v_i.session_id is null or v_s.student_id is distinct from p_student_id
     or p_correct is null or (coalesce(p_skipped, false) and p_correct) then
    raise exception 'record_mixed_attempt: refused';
  end if;
  if not exists (select 1 from mixed_attempts where session_id = p_session_id and seq = p_seq)
     and (v_s.finished_at is not null or now() > v_s.started_at + interval '1 day') then
    raise exception 'record_mixed_attempt: refused (session closed)';
  end if;

  insert into mixed_attempts (session_id, seq, student_id, class_id, practice_day, kind,
                              bank_key, correct, skipped, responses, verdicts,
                              misconception_ids, early, retry)
  values (p_session_id, p_seq, v_s.student_id, v_s.class_id, v_s.practice_day, v_i.kind,
          v_i.bank_key, p_correct, coalesce(p_skipped, false),
          coalesce(p_responses, '{}'::jsonb), coalesce(p_verdicts, '{}'::jsonb),
          -- W-5, plus 0091: a re-try carries none either (the panel counts
          -- every attempt as a first try).
          case when p_correct or coalesce(p_skipped, false) or v_i.retry_of is not null then '{}'::text[]
               else mixed_misconceptions_of(coalesce(p_verdicts, '{}'::jsonb)) end,
          v_i.early, v_i.retry_of is not null)
  on conflict (session_id, seq) do nothing;
  v_new := found;

  -- RV-5: a wrong (not skipped) answer on a PLANNED review item earns one
  -- re-try, the key's next template, at least `gap` places later.
  if v_new and v_s.review and v_i.retry_of is null and not p_correct
     and not coalesce(p_skipped, false) then
    select settings into v_set from mixed_settings_revision where revision = v_s.revision;
    if coalesce((v_set->>'review_retry_after_wrong')::integer, 0) >= 1 then
      select coalesce(max(seq), 0) + 1 into v_retry from mixed_session_items where session_id = p_session_id;
      -- At least gap places on; never before anything already answered, and
      -- after the key's other items in the session, so it isn't served next
      -- to the key's planned second item.
      select greatest(v_i.position + (v_set->>'review_same_skill_min_gap')::numeric,
                      coalesce((select max(si.position) from mixed_session_items si
                                  join mixed_attempts a on a.session_id = si.session_id and a.seq = si.seq
                                 where si.session_id = p_session_id), 0),
                      coalesce((select max(si.position) + (v_set->>'review_same_skill_min_gap')::numeric
                                  from mixed_session_items si
                                 where si.session_id = p_session_id and si.kind = v_i.kind
                                   and si.bank_key = v_i.bank_key and si.seq <> p_seq), 0)) + 0.5
        into v_pos;
      -- The next template after the original, wrapping (same owner),
      -- preferring one not yet served in this session.
      select p.* into v_next
        from practice_item p
       where p.owner_id = v_i.owner_id and p.status = 'ratified' and p.retired_at is null
         and ((v_i.kind = 'skill' and p.role = 'skill' and p.skill_id = v_i.bank_key
               and mixed_tier_ok(p.tier, v_s.student_id, p.skill_id))
           or (v_i.kind = 'discrimination' and p.role = 'discrimination'
               and split_part(p.item_id, '#', 1) = v_i.bank_key))
       order by exists (select 1 from mixed_session_items si
                         where si.session_id = p_session_id and si.owner_id = p.owner_id
                           and si.item_id = p.item_id),
                case when (p.position, p.item_id) > (select q.position, q.item_id from practice_item q
                                                       where q.owner_id = v_i.owner_id and q.item_id = v_i.item_id)
                     then 0 else 1 end,
                p.position, p.item_id
       limit 1;
      if v_next.item_id is not null then
        insert into mixed_session_items (session_id, seq, student_id, kind, bank_key, owner_id,
                                         item_id, fingerprint, row_index, row_values,
                                         early, position, retry_of)
        select p_session_id, v_retry, v_s.student_id, v_i.kind, v_i.bank_key, v_next.owner_id,
               v_next.item_id, v_next.fingerprint, r.idx,
               coalesce((select jsonb_object_agg(c.name, (v_next.value_table->'rows'->r.idx)->((c.i - 1)::int))
                           from jsonb_array_elements_text(v_next.value_table->'columns') with ordinality c(name, i)),
                        '{}'::jsonb),
               v_i.early, v_pos, p_seq
          from (select mixed_row_index(p_session_id, v_next.item_id || ':' || v_retry,
                                       jsonb_array_length(v_next.value_table->'rows')) as idx) r;
      else
        v_retry := null;
      end if;
    else
      v_retry := null;
    end if;
  end if;

  if v_new then
    update mixed_sessions s
       set score_right    = (select count(*) filter (where correct) from mixed_attempts
                              where session_id = s.id and not retry),
           score_answered = (select count(*) filter (where not skipped) from mixed_attempts
                              where session_id = s.id and not retry),
           last_saved_at  = now(),
           -- Finished when every planned item is answered and no re-try waits.
           finished_at    = case when (select count(*) from mixed_attempts
                                        where session_id = s.id and not retry) >= s.planned
                                  and not exists (select 1 from mixed_session_items si
                                                   where si.session_id = s.id and si.retry_of is not null
                                                     and not exists (select 1 from mixed_attempts a
                                                                      where a.session_id = si.session_id
                                                                        and a.seq = si.seq))
                                 then coalesce(s.finished_at, now()) else s.finished_at end
     where s.id = p_session_id;
  end if;

  if not v_new then
    select si.seq into v_retry from mixed_session_items si
     where si.session_id = p_session_id and si.retry_of = p_seq;
  end if;
  select * into v_a from mixed_attempts where session_id = p_session_id and seq = p_seq;
  return jsonb_build_object('replayed', not v_new, 'correct', v_a.correct,
                            'skipped', v_a.skipped, 'verdicts', v_a.verdicts,
                            'misconception_ids', to_jsonb(v_a.misconception_ids),
                            'retry_seq', v_retry);
end;
$$;

-- start_dol_practice v4: 0077's body, the document no longer copied.
create or replace function start_dol_practice(p_activity_id uuid, p_version_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_uid      uuid := auth.uid();
  v_content  jsonb;
  v_dol      jsonb;
  v_src      activities%rowtype;
  v_attempts integer;
  v_latest   section_checks%rowtype;
  v_mis      text[];
  v_id       uuid;
  v_n        integer;
  v_plan     jsonb;
  v_cap      integer := dol_practice_cap();
begin
  if v_uid is null then
    raise exception 'Not available' using errcode = '42501';
  end if;
  select v.content into v_content
  from activities a join activity_versions v on v.activity_id = a.id
  where a.id = p_activity_id and v.id = p_version_id
    and a.deleted_at is null and a.status = 'published';
  select s into v_dol
  from jsonb_array_elements(coalesce(v_content->'sections', '[]'::jsonb)) s
  where jsonb_typeof(s->'dol') = 'object'
  limit 1;
  if v_content is null or v_dol is null or coalesce((v_dol->'dol'->>'retake')::boolean, false) is not true then
    raise exception 'Not available' using errcode = '42501';
  end if;

  -- The skill and the bank owner come from the SOURCE activity (a Bank copy
  -- resolves through what it was copied from, DE-11).
  select src.* into v_src
  from activities a join activities src on src.id = coalesce(a.copied_from_activity_id, a.id)
  where a.id = p_activity_id;
  if v_src.primary_skill is null then
    raise exception 'Not available' using errcode = '42501';
  end if;

  select count(*) into v_attempts from section_checks
   where student_id = v_uid and activity_version_id = p_version_id and section_id = v_dol->>'id';
  if v_attempts <> 1 or exists (
       select 1 from dol_pass dp where dp.student_id = v_uid and dp.skill_id = v_src.primary_skill) then
    raise exception 'Not available' using errcode = '42501';
  end if;

  select id into v_id from dol_practice_sessions where student_id = v_uid and version_id = p_version_id;
  if v_id is not null then
    return jsonb_build_object('state', 'resume', 'session', dol_practice_session_payload(v_id));
  end if;

  -- What the first try showed (0061 reads the same verdict field).
  select * into v_latest from section_checks
   where student_id = v_uid and activity_version_id = p_version_id and section_id = v_dol->>'id'
   order by attempt_number desc limit 1;
  select coalesce(array_agg(distinct m), '{}') into v_mis
  from jsonb_each(coalesce(v_latest.verdicts, '{}'::jsonb)) e(k, v)
  cross join lateral jsonb_array_elements_text(coalesce(e.v->'misconceptionIds', '[]'::jsonb)) m;

  -- TP-3: v_cap ratified templates, the ones binding a shown misconception
  -- first. When exactly ONE template binds one and it has two or more rows, it
  -- also takes the last slot (§A), and the plan's length stays the same.
  with ranked as (
    select p.owner_id, p.item_id, h.hits,
           jsonb_array_length(p.value_table->'rows') as n_rows,
           row_number() over (order by h.hits desc, p.position, p.item_id) as rn
    from practice_item p
    cross join lateral (
      select count(*) as hits
      from jsonb_path_query(p.document, 'strict $.**.misconceptionId') x
      where x #>> '{}' = any (v_mis)) h
    where p.owner_id = v_src.owner_id and p.role = 'skill' and p.skill_id = v_src.primary_skill
      and p.status = 'ratified' and p.retired_at is null
      and mixed_tier_ok(p.tier, v_uid, p.skill_id)
  ), repeated as (
    select r.owner_id, r.item_id from ranked r
    where r.hits > 0 and r.n_rows >= 2 and v_cap >= 2
      and (select count(*) from ranked where hits > 0) = 1
  ), kept as (
    select owner_id, item_id, rn as seq, false as again from ranked
    where rn <= v_cap - (select count(*) from repeated)
  ), plan as (
    select owner_id, item_id, seq, again from kept
    union all
    select owner_id, item_id, (select count(*) from kept) + 1, true from repeated
  )
  select coalesce(jsonb_agg(jsonb_build_object('seq', seq, 'owner_id', owner_id, 'item_id', item_id, 'again', again)
                            order by seq), '[]'::jsonb)
    into v_plan
  from plan;
  v_n := jsonb_array_length(v_plan);
  if v_n = 0 then
    return jsonb_build_object('state', 'nothing_to_practise');
  end if;

  begin
    insert into dol_practice_sessions (student_id, activity_id, version_id, skill_id, planned)
    values (v_uid, p_activity_id, p_version_id, v_src.primary_skill, v_n)
    returning id into v_id;
  exception when unique_violation then
    -- Two tabs started at once; the other one won. Hand back its session.
    select id into v_id from dol_practice_sessions where student_id = v_uid and version_id = p_version_id;
    return jsonb_build_object('state', 'resume', 'session', dol_practice_session_payload(v_id));
  end;

  -- ER-4 / TP-4: snapshot each item with its drawn row (mixed practice's hash).
  insert into dol_practice_items (session_id, seq, student_id, owner_id, item_id, fingerprint,
                                  row_index, row_values)
  select v_id, t.seq, v_uid, p.owner_id, p.item_id, p.fingerprint, r.idx,
         coalesce((select jsonb_object_agg(c.name, (p.value_table->'rows'->r.idx)->((c.i - 1)::int))
                     from jsonb_array_elements_text(p.value_table->'columns') with ordinality c(name, i)),
                  '{}'::jsonb)
  from jsonb_to_recordset(v_plan) as t(seq integer, owner_id uuid, item_id text, again boolean)
  join practice_item p on p.owner_id = t.owner_id and p.item_id = t.item_id
  cross join lateral (select case when t.again
                                  then dol_practice_repeat_row(v_id, p.item_id, jsonb_array_length(p.value_table->'rows'))
                                  else mixed_row_index(v_id, p.item_id, jsonb_array_length(p.value_table->'rows'))
                             end as idx) r;

  return jsonb_build_object('state', 'started', 'session', dol_practice_session_payload(v_id));
end;
$$;

-- §F --------------------------------------------------------------------------
-- purge_soft_deleted v8: 0066's body plus step 8 and its count in the run notes.
create or replace function purge_soft_deleted()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_checks_activity int;
  v_checks_student  int;
  v_accounts        int := 0;
  v_blocked         int := 0;
  v_uid             uuid;
  v_boundary        timestamptz := analytics_rolled_boundary();
  v_unrolled        int := 0;
  v_practice_attempts int := 0;
  v_practice_sessions int := 0;
  v_sprint_attempts   int := 0;
  v_sprint_sessions   int := 0;
  v_mixed_attempts    int := 0;
  v_mixed_sessions    int := 0;
  v_revisions         int := 0;
  v_n               int;
begin
  select count(*) into v_unrolled
    from section_checks sc
   where sc.created_at >= coalesce(v_boundary, '-infinity'::timestamptz)
     and (sc.activity_id in (select id from activities
                              where deleted_at < now() - interval '30 days')
       or sc.activity_version_id in (select av.id from activity_versions av
                                       join activities a on a.id = av.activity_id
                                      where a.deleted_at < now() - interval '30 days')
       or sc.student_id in (select id from users
                             where deleted_at < now() - interval '30 days'));

  -- 1. Section checks belonging to purge-eligible ACTIVITIES (before the
  --    versions: activity_version_id is ON DELETE RESTRICT, 0022).
  delete from section_checks
   where activity_id in (
           select id from activities
            where deleted_at < now() - interval '30 days'
         )
      or activity_version_id in (
           select av.id from activity_versions av
             join activities a on a.id = av.activity_id
            where a.deleted_at < now() - interval '30 days'
         );
  get diagnostics v_checks_activity = row_count;

  -- 2. Submissions linked to deleted assignments (frozen table, 0029).
  delete from submissions
    where assignment_id in (
      select id from assignments where deleted_at < now() - interval '30 days'
    );

  -- 3. Assignments themselves
  delete from assignments where deleted_at < now() - interval '30 days';

  -- 4. Activity versions of deleted activities
  delete from activity_versions
    where activity_id in (
      select id from activities where deleted_at < now() - interval '30 days'
    );

  -- 5. Activities themselves (the rollups CASCADE from here — R1).
  delete from activities where deleted_at < now() - interval '30 days';

  -- 6. Section checks of explicitly-deleted accounts past their window.
  delete from section_checks sc
   where sc.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_checks_student = row_count;

  -- 6b. (0045, ER-16) Practice data of explicitly-deleted accounts.
  delete from fact_attempts fa
   where fa.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_practice_attempts = row_count;
  delete from practice_sessions ps
   where ps.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_practice_sessions = row_count;

  -- 6c. (0050) The same for the daily practice's rows.
  delete from sprint_attempts sa
   where sa.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_sprint_attempts = row_count;
  delete from sprint_sessions ss
   where ss.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_sprint_sessions = row_count;

  -- 6d. (0066) The same for mixed practice's rows. The item snapshots go with
  --     their sessions (they are answer keys, not the student's work).
  delete from mixed_attempts ma
   where ma.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_mixed_attempts = row_count;
  delete from mixed_session_items mi
   where mi.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  delete from mixed_sessions ms
   where ms.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_mixed_sessions = row_count;

  -- 7. Accounts (0023 precedence: eligible only once no work is retained and
  --    nothing else references the row).
  for v_uid in
    select u.id
      from users u
     where (u.deleted_at < now() - interval '30 days')
        or (
             u.role = 'student'
             and not exists (
               select 1
                 from class_members cm
                 join classes c on c.id = cm.class_id
                where cm.student_id = u.id
                  and cm.removed_at is null
                  and c.deleted_at is null
             )
             and coalesce(
                   (select max(greatest(cm.removed_at, c.deleted_at))
                      from class_members cm
                      join classes c on c.id = cm.class_id
                     where cm.student_id = u.id),
                   u.created_at
                 ) < now() - interval '400 days'
           )
     order by u.created_at
  loop
    if exists (select 1 from section_checks   x where x.student_id = v_uid)
    or exists (select 1 from activities       x where x.owner_id   = v_uid)
    or exists (select 1 from activity_versions x where x.created_by = v_uid)
    or exists (select 1 from assignments      x where x.teacher_id = v_uid)
    or exists (select 1 from classes          x where x.teacher_id = v_uid
                                                   or x.age_assertion_by = v_uid)
    or exists (select 1 from allowlist        x where x.added_by   = v_uid)
    or exists (select 1 from student_domain   x where x.added_by   = v_uid)
    then
      v_blocked := v_blocked + 1;
      continue;
    end if;

    -- (0045/0050/0066) A DORMANT student reaches here with practice data still
    -- held; delete it explicitly so it is counted.
    delete from fact_attempts where student_id = v_uid;
    get diagnostics v_n = row_count;
    v_practice_attempts := v_practice_attempts + v_n;
    delete from practice_sessions where student_id = v_uid;
    get diagnostics v_n = row_count;
    v_practice_sessions := v_practice_sessions + v_n;
    delete from sprint_attempts where student_id = v_uid;
    get diagnostics v_n = row_count;
    v_sprint_attempts := v_sprint_attempts + v_n;
    delete from sprint_sessions where student_id = v_uid;
    get diagnostics v_n = row_count;
    v_sprint_sessions := v_sprint_sessions + v_n;
    delete from mixed_attempts where student_id = v_uid;
    get diagnostics v_n = row_count;
    v_mixed_attempts := v_mixed_attempts + v_n;
    delete from mixed_session_items where student_id = v_uid;
    delete from mixed_sessions where student_id = v_uid;
    get diagnostics v_n = row_count;
    v_mixed_sessions := v_mixed_sessions + v_n;

    -- Mark this actor's audit rows BEFORE the delete (0024).
    update audit_log
       set metadata = coalesce(metadata, '{}'::jsonb)
                      || jsonb_build_object('actor_purged', true)
     where actor_id = v_uid;

    delete from auth.users where id = v_uid;
    v_accounts := v_accounts + 1;
  end loop;

  -- 8. (0112, D4) Question revisions whose item is gone (its owner's account
  --    was purged above or earlier; practice_item cascades from users), once
  --    no served row needs them. The served rows have no link to users by
  --    ruling, so a student's snapshot outlives the owner. A live item's
  --    revisions are never removed. A serve racing this step makes the delete
  --    hit the RESTRICT key; that night's sweep is skipped, never the purge.
  begin
    delete from practice_item_revision r
     where not exists (select 1 from practice_item p
                        where p.owner_id = r.owner_id and p.item_id = r.item_id)
       and not exists (select 1 from mixed_session_items mi
                        where mi.owner_id = r.owner_id and mi.item_id = r.item_id
                          and mi.fingerprint = r.fingerprint)
       and not exists (select 1 from dol_practice_items di
                        where di.owner_id = r.owner_id and di.item_id = r.item_id
                          and di.fingerprint = r.fingerprint);
    get diagnostics v_revisions = row_count;
  exception when foreign_key_violation then
    v_revisions := 0;
  end;

  insert into analytics_job_runs (
    job_name, section_check_rows, purge_unrolled_destroyed, notes
  )
  values (
    'purge',
    (select count(*) from section_checks),
    v_unrolled,
    format('checks purged %s by activity, %s by student; accounts purged %s, blocked %s; practice purged %s attempts, %s sessions; sprint purged %s attempts, %s sessions; mixed purged %s attempts, %s sessions; practice revisions purged %s',
           v_checks_activity, v_checks_student, v_accounts, v_blocked,
           v_practice_attempts, v_practice_sessions,
           v_sprint_attempts, v_sprint_sessions,
           v_mixed_attempts, v_mixed_sessions, v_revisions)
  );

  raise notice
    'purge_soft_deleted: section_checks %+% (activity/student), accounts purged %, accounts blocked %, practice attempts %, practice sessions %, sprint attempts %, sprint sessions %, mixed attempts %, mixed sessions %',
    v_checks_activity, v_checks_student, v_accounts, v_blocked,
    v_practice_attempts, v_practice_sessions, v_sprint_attempts, v_sprint_sessions,
    v_mixed_attempts, v_mixed_sessions;
end;
$$;

revoke execute on function purge_soft_deleted() from public, anon, authenticated;

-- =============================================================================
-- Verification lives in scripts/verify-0112.sql (registered in the verify
-- runner). Re-run verify-0066, verify-0072, verify-0077 and verify-0091 after:
-- they serve through the restated writers.
-- =============================================================================
