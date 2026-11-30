-- verify-0112.sql — each served practice question stored once (migration 0112,
-- review 2026-11-26 D4). Run with `pnpm verify:auth --target live|local`.
-- §A reads the catalog and the bank only; §B is a self-fixturing
-- EXPECTED-ROLLBACK block, so nothing persists (P7).
--
-- The serve-time writers are exercised end to end by verify-0066 (B7 checks
-- the served revision against the bank), verify-0072, verify-0077 and
-- verify-0091; these rows pin what the revision store itself must do.

-- @section A-posture
-- @expect-rows
select 'revision_table_locked',
       c.relrowsecurity and c.relforcerowsecurity
       and not exists (select 1 from pg_policy p where p.polrelid = c.oid)
       and not has_table_privilege('anon', c.oid, 'select')
       and not has_table_privilege('authenticated', c.oid, 'select')
       and has_table_privilege('service_role', c.oid, 'select'),
       'practice_item_revision: RLS forced, no policies, no client read, service role reads'
from pg_class c join pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public'
where c.relname = 'practice_item_revision';
select 'item_tables_reference_revision_restrict',
       (select count(*) from pg_constraint k
         where k.contype = 'f' and k.confdeltype = 'r'
           and k.confrelid = 'public.practice_item_revision'::regclass
           and k.conrelid in ('public.mixed_session_items'::regclass, 'public.dol_practice_items'::regclass)) = 2,
       'both item tables key (owner_id, item_id, fingerprint) to a revision, ON DELETE RESTRICT';
select 'no_document_copy_left',
       not exists (select 1 from information_schema.columns
                    where table_schema = 'public' and column_name = 'document'
                      and table_name in ('mixed_session_items', 'dol_practice_items'))
       and (select bool_and(prosrc !~ 'row_index,\s*document') from pg_proc
             where proname in ('start_mixed_session', 'record_mixed_attempt', 'start_dol_practice')),
       'neither item table has a document column; no writer inserts one';
select 'revision_trigger_installed',
       exists (select 1 from pg_trigger t where t.tgrelid = 'public.practice_item'::regclass
                 and t.tgname = 'practice_item_record_revision' and not t.tgisinternal)
       and not has_function_privilege('public', 'public.practice_item_record_revision()', 'execute'),
       'practice_item records each revision; the trigger function is not callable by PUBLIC';
select 'every_bank_item_has_its_revision',
       not exists (select 1 from practice_item p
                    where not exists (select 1 from practice_item_revision r
                                       where r.owner_id = p.owner_id and r.item_id = p.item_id
                                         and r.fingerprint = p.fingerprint)),
       'each practice_item row''s current fingerprint has a revision (the next serve can reference it)';
select 'purge_sweeps_orphan_revisions',
       (select prosrc like '%delete from practice_item_revision%'
               and prosrc like '%practice revisions purged%'
          from pg_proc where proname = 'purge_soft_deleted'),
       'purge_soft_deleted step 8 removes a gone item''s unneeded revisions, counted';

-- @section B-behavioral
-- @local-only (builds users, a class, a bank item and a served row)
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_o    uuid := gen_random_uuid();   -- the bank owner
  v_t    uuid := gen_random_uuid();   -- the class teacher
  v_s    uuid := gen_random_uuid();   -- a student
  v_k    uuid;
  v_sess uuid;
  v_rev  text := repeat('9', 64);
  v_fp1  text := repeat('c', 64);
  v_fp2  text := repeat('d', 64);
  v_tab  jsonb := '{"columns": ["x"], "rows": [[1]]}';
  v_ok   boolean;
  n      integer := 0;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  select u, 'vfy0112-' || o || '@vfy0112.example', '{}'::jsonb
    from unnest(array[v_o, v_t, v_s]) with ordinality x(u, o);
  update users set role = 'teacher' where id in (v_o, v_t);
  update users set role = 'student' where id = v_s;
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version)
  values (v_t, 'vfy 0112', v_t, 'vfy') returning id into v_k;
  insert into class_members (class_id, student_id) values (v_k, v_s);

  -- B1 an import records the revision
  insert into practice_item (owner_id, item_id, bank_path, role, skill_id, chain_id,
                             status, position, document, seed_spec, value_table, fingerprint)
  values (v_o, 'vfy0112#one', 'banks/vfy/one.md', 'skill', 'skill.vfy0112', 'chain.vfy0112',
          'ratified', 0, '{"t":"v1"}', '{}', v_tab, v_fp1);
  if (select document from practice_item_revision
       where owner_id = v_o and item_id = 'vfy0112#one' and fingerprint = v_fp1) is distinct from '{"t":"v1"}'::jsonb then
    raise exception 'FAIL B1: no revision recorded on insert';
  end if;
  n := n + 1;

  -- B2 a re-import with the same fingerprint (fresh minted ids) keeps the
  -- FIRST document: served rows keep the ids they were served with
  update practice_item set document = '{"t":"v1-reminted"}' where owner_id = v_o and item_id = 'vfy0112#one';
  update practice_item set fingerprint = v_fp1 where owner_id = v_o and item_id = 'vfy0112#one';
  if (select document from practice_item_revision
       where owner_id = v_o and item_id = 'vfy0112#one' and fingerprint = v_fp1) is distinct from '{"t":"v1"}'::jsonb then
    raise exception 'FAIL B2: an unchanged fingerprint replaced its revision';
  end if;
  n := n + 1;

  -- B3 serve it, then re-import a CHANGED item mid-session: the served row
  -- still resolves to the document it was served (the snapshot guarantee)
  perform sync_mixed_settings(jsonb_build_object('revision', v_rev, 'graph_version', 'vfy', 'settings',
    '{"mixed_step_intervals": [1, 3, 7, 14, 28], "mixed_wrong_drop": 1, "mixed_items_per_session": 6,
      "mixed_max_discrimination": 1, "mixed_new_skills_per_session": 2, "mixed_struggling_window": 5,
      "mixed_struggling_min_right": 3}'::jsonb), true);
  insert into mixed_sessions (class_id, student_id, practice_day, ordinal, revision, graded,
                              planned, keep_until)
  values (v_k, v_s, current_date, 1, v_rev, false, 1, current_date + 100) returning id into v_sess;
  insert into mixed_session_items (session_id, seq, student_id, kind, bank_key, owner_id,
                                   item_id, fingerprint, row_index, row_values)
  values (v_sess, 1, v_s, 'skill', 'skill.vfy0112', v_o, 'vfy0112#one', v_fp1, 0, '{"x": 1}');
  update practice_item set document = '{"t":"v2"}', fingerprint = v_fp2
   where owner_id = v_o and item_id = 'vfy0112#one';
  if (select r.document from mixed_session_items si
        join practice_item_revision r using (owner_id, item_id, fingerprint)
       where si.session_id = v_sess and si.seq = 1) is distinct from '{"t":"v1"}'::jsonb
     or (select document from practice_item_revision
          where owner_id = v_o and item_id = 'vfy0112#one' and fingerprint = v_fp2) is distinct from '{"t":"v2"}'::jsonb then
    raise exception 'FAIL B3: the served row lost its document, or the new revision is missing';
  end if;
  n := n + 1;

  -- B4 a served row's revision cannot be deleted; a serve naming no revision is refused
  begin
    delete from practice_item_revision where owner_id = v_o and item_id = 'vfy0112#one' and fingerprint = v_fp1;
    v_ok := false;
  exception when foreign_key_violation then
    v_ok := true;
  end;
  if not v_ok then
    raise exception 'FAIL B4: a revision a served row needs was deleted';
  end if;
  begin
    insert into mixed_session_items (session_id, seq, student_id, kind, bank_key, owner_id,
                                     item_id, fingerprint, row_index, row_values)
    values (v_sess, 2, v_s, 'skill', 'skill.vfy0112', v_o, 'vfy0112#one', repeat('e', 64), 0, '{}');
    v_ok := false;
  exception when foreign_key_violation then
    v_ok := true;
  end;
  if not v_ok then
    raise exception 'FAIL B4: a served row named a revision that does not exist';
  end if;
  n := n + 1;

  -- B5 the owner's bank is gone (practice_item cascades from users): the
  -- purge removes the revision no served row needs, keeps the one that is
  -- needed, and counts what it removed
  delete from practice_item where owner_id = v_o;
  perform purge_soft_deleted();
  if exists (select 1 from practice_item_revision where owner_id = v_o and fingerprint = v_fp2)
     or not exists (select 1 from practice_item_revision where owner_id = v_o and fingerprint = v_fp1)
     or coalesce((select (regexp_match(notes, 'practice revisions purged ([0-9]+)'))[1]::int
                    from analytics_job_runs where job_name = 'purge' order by id desc limit 1), 0) < 1 then
    raise exception 'FAIL B5: the purge''s revision sweep';
  end if;
  n := n + 1;

  -- B6 once the session is gone too, the last revision goes
  delete from mixed_session_items where session_id = v_sess;
  perform purge_soft_deleted();
  if exists (select 1 from practice_item_revision where owner_id = v_o) then
    raise exception 'FAIL B6: a gone item''s last revision outlived its served row';
  end if;
  n := n + 1;

  raise exception 'EXPECTED ROLLBACK >>> B-practice-revisions: %/6', n;
end
$vfy$;
