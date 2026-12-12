-- verify-0128.sql — a class's lesson list, the student's Next up, and check-ins
-- (migration 0128; docs/design/numeracy-lesson-list.md NL-1…NL-7, NL-10).
-- Run with `pnpm verify:auth --target live|local`. §A reads the catalog only;
-- §B–§D are self-fixturing EXPECTED-ROLLBACK blocks, so nothing persists (P7).
--
-- §B writes every expected state out by hand for one student per shape, and
-- holds class_lesson_states against Home's own rule (isFinished): part done,
-- done, done on an earlier version, done earlier but restarted on the current
-- one, a section_total of null.

-- @section A-catalog-posture
-- @expect-rows
select 'client_functions_posture',
       (select count(*) = 12 and bool_and(p.prosecdef and p.proconfig @> array['search_path=public']
               and has_function_privilege('authenticated', p.oid, 'execute')
               and not has_function_privilege('anon', p.oid, 'execute'))
          from pg_proc p join pg_namespace n on n.oid = p.pronamespace and n.nspname = 'public'
         where p.proname in ('class_lessons', 'class_check_ins', 'my_class_lessons', 'my_next_lessons',
               'add_class_lessons', 'update_class_lesson', 'delete_class_lesson', 'reorder_class_lessons',
               'set_lesson_activities', 'copy_class_lessons', 'set_lesson_check_in', 'set_lesson_tick')),
       '0128: twelve definer functions for signed-in callers only, search_path pinned';
select 'helpers_have_no_client_grant',
       (select count(*) = 3 and bool_and(p.prosecdef
               and not has_function_privilege('authenticated', p.oid, 'execute')
               and not has_function_privilege('anon', p.oid, 'execute'))
          from pg_proc p join pg_namespace n on n.oid = p.pronamespace and n.nspname = 'public'
         where p.proname in ('class_lesson_states', 'class_lesson_begin', 'class_lesson_audit')),
       'the helpers trust their caller, so no client may call them';
select 'tables_closed_to_clients',
       (select count(*) = 3 and bool_and(c.relrowsecurity and c.relforcerowsecurity
               and not has_table_privilege('authenticated', c.oid, 'select,insert,update,delete')
               and not has_table_privilege('anon', c.oid, 'select,insert,update,delete'))
          from pg_class c join pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public'
         where c.relname in ('class_lesson', 'class_lesson_activity', 'class_lesson_mark'))
       and not exists (select 1 from pg_policies where schemaname = 'public'
                        and tablename in ('class_lesson', 'class_lesson_activity', 'class_lesson_mark')),
       'no client reads or writes the three tables; the functions are the only doors';

-- @section B-states-and-next
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_t uuid := gen_random_uuid(); v_s uuid := gen_random_uuid(); v_r uuid := gen_random_uuid();
  v_k uuid; a uuid[] := '{}'; v_old uuid[] := '{}'; v_cur uuid[] := '{}'; v_id uuid; v_v uuid;
  l uuid[]; j jsonb; i integer; v_got text;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  select u, 'vfy0128b-' || o || '@vfy0128.example', '{}'::jsonb from unnest(array[v_t, v_s, v_r]) with ordinality x(u, o);
  update users set role = 'teacher', timezone = 'UTC' where id = v_t;
  update users set role = 'student' where id in (v_s, v_r);
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version, school_year_ends_on)
  values (v_t, 'vfy 0128', v_t, 'vfy', current_date + 100) returning id into v_k;
  insert into class_members (class_id, student_id) values (v_k, v_s), (v_k, v_r);
  update class_members set removed_at = now() where class_id = v_k and student_id = v_r;

  -- Seven activities, each with an earlier version and a current one.
  for i in 1..7 loop
    insert into activities (owner_id, title, slug, status) values (v_t, 'A' || i, 'vfy128-' || i, 'published') returning id into v_id;
    a := a || v_id;
    insert into activity_versions (activity_id, version_num, content, created_by) values (v_id, 1, '{}', v_t) returning id into v_v;
    v_old := v_old || v_v;
    insert into activity_versions (activity_id, version_num, content, created_by) values (v_id, 2, '{}', v_t) returning id into v_v;
    v_cur := v_cur || v_v;
    update activities set current_version_id = v_v where id = v_id;
  end loop;
  insert into section_checks (student_id, activity_id, activity_version_id, section_id, attempt_number, responses, verdicts, section_total, created_at)
  values (v_s, a[1], v_cur[1], 's1', 1, '{}', '{}', 2, now() - interval '5 hours'),  -- A1 done: both sections
         (v_s, a[1], v_cur[1], 's2', 1, '{}', '{}', 2, now() - interval '3 hours'),
         (v_s, a[1], v_cur[1], 's1', 2, '{}', '{}', 2, now() - interval '1 hours'),  --   a later retry moves nothing
         (v_s, a[2], v_cur[2], 's1', 1, '{}', '{}', 2, now()),                       -- A2 part done
         (v_s, a[3], v_old[3], 's1', 1, '{}', '{}', 1, now() - interval '9 hours'),  -- A3 done on the earlier version
         (v_s, a[4], v_old[4], 's1', 1, '{}', '{}', 1, now()),                       -- A4 done earlier, restarted
         (v_s, a[4], v_cur[4], 's1', 1, '{}', '{}', 2, now()),
         (v_s, a[5], v_cur[5], 's1', 1, '{}', '{}', null, now());                    -- A5 no total: never guessed done

  perform set_config('request.jwt.claims', json_build_object('sub', v_t, 'role', 'authenticated')::text, true);
  j := add_class_lessons(v_k, '[{"label":"1","title":"done"},{"label":"2","title":"part"},{"label":"3","title":"earlier"},
        {"label":"4","title":"restarted"},{"label":"5","title":"no total"},{"label":"6","title":"workbook","source_line":"p19"},
        {"label":"MC1","title":"check","check_in":true},{"label":"8","title":"both"},{"label":"9","title":"hidden"}]');
  select array_agg((e ->> 'id')::uuid order by o) into l from jsonb_array_elements(j -> 'lessons') with ordinality x(e, o);
  perform set_lesson_activities(l[1], array[a[1]]);
  perform set_lesson_activities(l[2], array[a[2]]);
  perform set_lesson_activities(l[3], array[a[3]]);
  perform set_lesson_activities(l[4], array[a[4]]);
  perform set_lesson_activities(l[5], array[a[5]]);
  perform set_lesson_activities(l[7], array[a[1]]);          -- one activity, two lessons (NL-1)
  perform set_lesson_activities(l[8], array[a[1], a[2]]);    -- one of two finished
  perform set_lesson_activities(l[9], array[a[6]]);
  update activities set status = 'archived' where id = a[6]; -- hidden after it was attached

  -- B1: every state, by hand.
  select string_agg(s.state || ':' || s.open_count, ' ' order by s.ord) into v_got from class_lesson_states(v_k, v_s) s;
  if v_got is distinct from 'done:1 open:1 done:1 open:1 open:1 open:0 ready:1 open:2 open:0' then
    raise exception 'B1 states: %', v_got;
  end if;
  -- B2: finished_at is when the LAST section was first checked, not a retry.
  if (select finished_at from class_lesson_states(v_k, v_s) where lesson_id = l[1]) is distinct from now() - interval '3 hours' then
    raise exception 'B2 finished_at';
  end if;
  -- B3: a removed student is in no read.
  if exists (select 1 from class_lesson_states(v_k) where student_id = v_r) then raise exception 'B3 removed student shown'; end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  -- B4: next is the first lesson not done, the same on the list and on Home.
  j := my_class_lessons(v_k);
  if (j ->> 'next_id')::uuid is distinct from l[2] or (my_next_lessons() -> 0 -> 'next' ->> 'id')::uuid is distinct from l[2] then
    raise exception 'B4 next: %', j ->> 'next_id';
  end if;
  -- B5: a hidden activity's title never reaches the student, and its lesson
  -- can be ticked like a workbook one (NL-4).
  if j::text like '%A6%' or not (j -> 'lessons' -> 8 ->> 'can_tick')::boolean or (j -> 'lessons' -> 0 ->> 'can_tick')::boolean then
    raise exception 'B5 hidden activity';
  end if;
  if my_next_lessons() -> 0 -> 'activity_ids' ? a[6]::text or not my_next_lessons() -> 0 -> 'activity_ids' ? a[1]::text then
    raise exception 'B5 ids on Home';
  end if;
  -- B11: "done" here is Home's done (my_activity_progress, read the way the
  -- app's isFinished reads it), for each lesson holding one activity.
  if exists (
    select 1 from generate_series(1, 5) n
      join my_activity_progress() p on p.activity_id = a[n]
      join class_lesson_states(v_k, v_s) s on s.lesson_id = l[n]
     where (s.state = 'done') is distinct from
           (case when p.sections_checked > 0 then coalesce(p.sections_checked >= p.sections_total, false) else p.earlier_done end))
     or (select count(*) from my_activity_progress() p where p.activity_id = any (a[1:5])) <> 5 then
    raise exception 'B11 disagrees with Home';
  end if;
  -- B6: a tick finishes a workbook lesson, and undo takes it back.
  j := set_lesson_tick(l[6], true);
  if j -> 'lessons' -> 5 ->> 'state' <> 'done' then raise exception 'B6 tick'; end if;
  j := set_lesson_tick(l[6], false);
  if j -> 'lessons' -> 5 ->> 'state' <> 'open' then raise exception 'B6 untick'; end if;
  perform set_lesson_tick(l[6], true);
  -- B7: a lesson with an activity refuses a tick.
  begin
    perform set_lesson_tick(l[2], true); raise exception 'B7 ticked a lesson with an activity';
  exception when raise_exception then if sqlerrm <> 'has_activities' then raise; end if; end;

  perform set_config('request.jwt.claims', json_build_object('sub', v_t, 'role', 'authenticated')::text, true);
  -- B8: the teacher's counts keep a tick apart from checked work (NL-5).
  j := class_lessons(v_k);
  if (j -> 'lessons' -> 5 ->> 'ticked') <> '1' or (j -> 'lessons' -> 5 ->> 'done') <> '0' or (j -> 'lessons' -> 0 ->> 'done') <> '1' then
    raise exception 'B8 counts: %', j -> 'lessons' -> 5;
  end if;
  -- B9: the tick survives the lesson gaining an activity; a lesson finished by
  -- checking reopens when one is added.
  perform set_lesson_activities(l[6], array[a[7]]);
  perform set_lesson_activities(l[1], array[a[1], a[7]]);
  select string_agg(s.state, ' ' order by s.ord) into v_got from class_lesson_states(v_k, v_s) s where s.lesson_id in (l[1], l[6]);
  if v_got is distinct from 'open done' then raise exception 'B9: %', v_got; end if;
  -- B10: taking an activity out of the class takes it out of its lessons.
  perform unshare_activity_from_class(v_k, a[7]);
  if exists (select 1 from class_lesson_activity where activity_id = a[7]) then raise exception 'B10'; end if;
  raise exception 'EXPECTED ROLLBACK >>> B states and next';
end $vfy$;

-- @section C-check-ins
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_t uuid := gen_random_uuid(); v_t2 uuid := gen_random_uuid(); v_s uuid := gen_random_uuid(); v_p uuid := gen_random_uuid();
  v_k uuid; l uuid[]; j jsonb; v_n integer;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  select u, 'vfy0128c-' || o || '@vfy0128.example', '{}'::jsonb from unnest(array[v_t, v_t2, v_s, v_p]) with ordinality x(u, o);
  update users set role = 'teacher', timezone = 'UTC' where id in (v_t, v_t2);
  update users set role = 'student' where id in (v_s, v_p);
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version, school_year_ends_on)
  values (v_t, 'vfy 0128', v_t, 'vfy', current_date + 100) returning id into v_k;
  insert into class_members (class_id, student_id) values (v_k, v_s), (v_k, v_p);
  perform set_config('request.jwt.claims', json_build_object('sub', v_t, 'role', 'authenticated')::text, true);
  j := add_class_lessons(v_k, '[{"label":"MC1","title":"paper check","check_in":true},{"label":"2","title":"after"}]');
  select array_agg((e ->> 'id')::uuid order by o) into l from jsonb_array_elements(j -> 'lessons') with ordinality x(e, o);

  -- C1: finishing the work does not move Next up past a check-in (NL-6a).
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  j := set_lesson_tick(l[1], true);
  if j -> 'lessons' -> 0 ->> 'state' <> 'ready' or (j ->> 'next_id')::uuid <> l[1] then raise exception 'C1 %', j; end if;
  -- C2: a student records no check-in.
  begin
    perform set_lesson_check_in(l[1], v_s, 'checked_in'); raise exception 'C2 student checked themself in';
  exception when insufficient_privilege then null; end;

  perform set_config('request.jwt.claims', json_build_object('sub', v_t, 'role', 'authenticated')::text, true);
  -- C3: Not yet holds it; Checked in replaces Not yet and moves Next up; undo returns to ready.
  perform set_lesson_check_in(l[1], v_s, 'not_yet');
  if (select state from class_lesson_states(v_k, v_s) where lesson_id = l[1]) <> 'not_yet' then raise exception 'C3 not yet'; end if;
  perform set_lesson_check_in(l[1], v_s, 'checked_in');
  if (select state from class_lesson_states(v_k, v_s) where lesson_id = l[1]) <> 'done'
     or (select count(*) from class_lesson_mark where lesson_id = l[1] and student_id = v_s and kind <> 'ticked') <> 1 then
    raise exception 'C3 checked in';
  end if;
  perform set_lesson_check_in(l[1], v_s, null);
  if (select state from class_lesson_states(v_k, v_s) where lesson_id = l[1]) <> 'ready' then raise exception 'C3 undo'; end if;
  -- C4: a student who did it on paper can be checked in with nothing finished.
  perform set_lesson_check_in(l[1], v_p, 'checked_in');
  if (select state from class_lesson_states(v_k, v_p) where lesson_id = l[1]) <> 'done' then raise exception 'C4'; end if;
  -- C5: the same button twice writes one row and one audit entry.
  select count(*) into v_n from audit_log where target_id = v_k and metadata ->> 'op' = 'lesson_check_in';
  perform set_lesson_check_in(l[1], v_p, 'checked_in');
  if (select count(*) from audit_log where target_id = v_k and metadata ->> 'op' = 'lesson_check_in') <> v_n or v_n <> 4 then
    raise exception 'C5 audit %', v_n;
  end if;
  -- C6: only a check-in lesson takes one.
  begin
    perform set_lesson_check_in(l[2], v_s, 'checked_in'); raise exception 'C6';
  exception when raise_exception then if sqlerrm <> 'not_a_check_in' then raise; end if; end;
  -- C7: another teacher reads and writes nothing here.
  perform set_config('request.jwt.claims', json_build_object('sub', v_t2, 'role', 'authenticated')::text, true);
  begin perform class_lessons(v_k); raise exception 'C7 list'; exception when insufficient_privilege then null; end;
  begin perform class_check_ins(v_k); raise exception 'C7 check-ins'; exception when insufficient_privilege then null; end;
  begin perform set_lesson_check_in(l[1], v_s, 'checked_in'); raise exception 'C7 mark'; exception when insufficient_privilege then null; end;
  begin perform my_class_lessons(v_k); raise exception 'C7 student read'; exception when insufficient_privilege then null; end;
  -- … and neither does a student of the class, through any teacher function.
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  begin perform class_lessons(v_k); raise exception 'C7s list'; exception when insufficient_privilege then null; end;
  begin perform class_check_ins(v_k); raise exception 'C7s check-ins'; exception when insufficient_privilege then null; end;
  begin perform add_class_lessons(v_k, '[{"title":"x"}]'); raise exception 'C7s add'; exception when insufficient_privilege then null; end;
  begin perform update_class_lesson(l[1], '', 'x', '', false); raise exception 'C7s update'; exception when insufficient_privilege then null; end;
  begin perform delete_class_lesson(l[1]); raise exception 'C7s delete'; exception when insufficient_privilege then null; end;
  begin perform reorder_class_lessons(v_k, l); raise exception 'C7s reorder'; exception when insufficient_privilege then null; end;
  begin perform set_lesson_activities(l[1], '{}'); raise exception 'C7s activities'; exception when insufficient_privilege then null; end;
  begin perform copy_class_lessons(v_k, v_k); raise exception 'C7s copy'; exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims', json_build_object('sub', v_t2, 'role', 'authenticated')::text, true);
  -- C8: purging the teacher keeps the student's mark (marked_by goes blank).
  if (select confdeltype from pg_constraint where conrelid = 'class_lesson_mark'::regclass
        and contype = 'f' and conkey = array[(select attnum from pg_attribute
            where attrelid = 'class_lesson_mark'::regclass and attname = 'marked_by')]) <> 'n' then raise exception 'C8'; end if;
  -- C9: an archived class is closed to its students (0116).
  update classes set archived_at = now() where id = v_k;
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  if my_next_lessons() <> '[]'::jsonb then raise exception 'C9 home'; end if;
  begin perform set_lesson_tick(l[1], false); raise exception 'C9 tick'; exception when insufficient_privilege then null; end;
  raise exception 'EXPECTED ROLLBACK >>> C check-ins';
end $vfy$;

-- @section D-list-writes
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_t uuid := gen_random_uuid(); v_k uuid; v_k2 uuid; a1 uuid; a2 uuid; v_v uuid; l uuid[]; j jsonb;
begin
  insert into auth.users (id, email, raw_user_meta_data) values (v_t, 'vfy0128d@vfy0128.example', '{}');
  update users set role = 'teacher', timezone = 'UTC' where id = v_t;
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version, school_year_ends_on)
  values (v_t, 'vfy 0128', v_t, 'vfy', current_date + 100) returning id into v_k;
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version, school_year_ends_on)
  values (v_t, 'vfy 0128 two', v_t, 'vfy', current_date + 100) returning id into v_k2;
  insert into activities (owner_id, title, slug, status) values (v_t, 'One', 'vfy128-d1', 'published') returning id into a1;
  insert into activity_versions (activity_id, version_num, content, created_by) values (a1, 1, '{}', v_t) returning id into v_v;
  update activities set current_version_id = v_v where id = a1;
  insert into activities (owner_id, title, slug, status) values (v_t, 'Draft', 'vfy128-d2', 'draft') returning id into a2;
  perform set_config('request.jwt.claims', json_build_object('sub', v_t, 'role', 'authenticated')::text, true);

  j := add_class_lessons(v_k, '[{"label":"1","title":"one"},{"label":"2","title":"two"}]');
  select array_agg((e ->> 'id')::uuid order by o) into l from jsonb_array_elements(j -> 'lessons') with ordinality x(e, o);
  -- D1: attaching adds the activity to the class; a draft is refused, whole.
  perform set_lesson_activities(l[1], array[a1]);
  if not exists (select 1 from class_activities where class_id = v_k and activity_id = a1) then raise exception 'D1 not shared'; end if;
  begin
    perform set_lesson_activities(l[1], array[a1, a2]); raise exception 'D1 draft attached';
  exception when raise_exception then if sqlerrm <> 'Activity is not published' then raise; end if; end;
  -- D2: reorder takes exactly the class's lessons.
  j := reorder_class_lessons(v_k, array[l[2], l[1]]);
  if j -> 'lessons' -> 0 ->> 'title' <> 'two' then raise exception 'D2 order'; end if;
  begin
    perform reorder_class_lessons(v_k, array[l[1]]); raise exception 'D2 stale';
  exception when raise_exception then if sqlerrm <> 'reorder_mismatch' then raise; end if; end;
  -- D3: copy brings lessons and activities in order, and only into an empty list.
  j := copy_class_lessons(v_k, v_k2);
  if jsonb_array_length(j -> 'lessons') <> 2 or j -> 'lessons' -> 1 -> 'activities' -> 0 ->> 'title' <> 'One'
     or not exists (select 1 from class_activities where class_id = v_k2 and activity_id = a1) then raise exception 'D3 %', j; end if;
  begin
    perform copy_class_lessons(v_k, v_k2); raise exception 'D3 twice';
  exception when raise_exception then if sqlerrm <> 'list_not_empty' then raise; end if; end;
  -- D4: a paste is all or none.
  begin
    perform add_class_lessons(v_k, '[{"title":"ok"},{"title":"  "}]'); raise exception 'D4 blank title';
  exception when check_violation then null; end;
  if (select count(*) from class_lesson where class_id = v_k) <> 2 then raise exception 'D4 part added'; end if;
  begin
    perform add_class_lessons(v_k, (select jsonb_agg('{"title":"x"}'::jsonb) from generate_series(1, 99))); raise exception 'D4 cap';
  exception when raise_exception then if sqlerrm <> 'too_many_lessons' then raise; end if; end;
  -- D5: deleting a lesson leaves its activity in the class.
  perform delete_class_lesson(l[1]);
  if not exists (select 1 from class_activities where class_id = v_k and activity_id = a1) then raise exception 'D5'; end if;
  -- D6: edit trims, and a blank source line is no line.
  j := update_class_lesson(l[2], ' 2b ', ' New ', '  ', true);
  if j -> 'lessons' -> 0 ->> 'label' <> '2b' or j -> 'lessons' -> 0 ->> 'title' <> 'New'
     or j -> 'lessons' -> 0 -> 'source_line' <> 'null'::jsonb or not (j -> 'lessons' -> 0 ->> 'check_in')::boolean then raise exception 'D6 %', j; end if;
  raise exception 'EXPECTED ROLLBACK >>> D list writes';
end $vfy$;
