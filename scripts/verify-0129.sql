-- verify-0129.sql — the unit tracker keeps to a class's lesson list (migration
-- 0129, NL-13; docs/design/numeracy-lesson-list.md). Run with
-- `pnpm verify:auth --target live|local`. §A reads the catalog only; §B is a
-- self-fixturing EXPECTED-ROLLBACK block, so nothing persists (P7).

-- @section A-catalog-posture
-- @expect-rows
select 'rows_helper_posture',
       (select p.prosecdef and p.proconfig @> array['search_path=public']
          from pg_proc p where p.oid = 'unit_tracker_rows(uuid)'::regprocedure)
       and not has_function_privilege('authenticated', 'unit_tracker_rows(uuid)', 'execute')
       and not has_function_privilege('anon', 'unit_tracker_rows(uuid)', 'execute'),
       '0129: unit_tracker_rows trusts its caller, so no client may call it; search_path pinned';

-- @section B-rows
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_t uuid := gen_random_uuid(); v_o uuid := gen_random_uuid(); v_s uuid := gen_random_uuid();
  v_k uuid; v_k2 uuid; a uuid[]; o1 uuid; c1 uuid; c2 uuid; l uuid[];
  v_whole text := 'one:s1 one:s2 one:s3 two:s1 two:s4';
  v_got text; j jsonb;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  select u, 'vfy0129-' || o || '@vfy0129.example', '{}'::jsonb from unnest(array[v_t, v_o, v_s]) with ordinality x(u, o);
  update users set role = 'teacher', timezone = 'UTC' where id in (v_t, v_o);
  update users set role = 'student' where id = v_s;
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version, school_year_ends_on)
  values (v_t, 'vfy 0129', v_t, 'vfy', current_date + 100) returning id into v_k;
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version, school_year_ends_on)
  values (v_t, 'vfy 0129 no list', v_t, 'vfy', current_date + 100) returning id into v_k2;
  insert into class_members (class_id, student_id) values (v_k, v_s);

  -- Unit one (owner t): s1, s2, s3, and a consolidation that names s3. Unit two
  -- (owner o) has the SAME skill id s1, and s4; the class holds a copy of s1's.
  with x as (
    insert into activities (owner_id, title, slug, status, source_path, primary_skill, unit, consolidates_chain)
    values (v_t, 'One', 'vfy129-1', 'published', 'c/01.md', 's1', 'one', null),
           (v_t, 'Two', 'vfy129-2', 'published', 'c/02.md', 's2', 'one', null),
           (v_t, 'Three', 'vfy129-3', 'published', 'c/03.md', 's3', 'one', null),
           (v_t, 'Together', 'vfy129-4', 'published', 'c/04.md', 's3', 'one', 'chain.vfy129')
    returning id, slug)
  select array_agg(id order by slug) into a from x;
  insert into activities (owner_id, title, slug, status, source_path, primary_skill, unit)
  values (v_o, 'Other one', 'vfy129-o1', 'published', 'd/01.md', 's1', 'two') returning id into o1;
  insert into activities (owner_id, title, slug, status, source_path, primary_skill, unit)
  values (v_o, 'Other four', 'vfy129-o4', 'published', 'd/04.md', 's4', 'two');
  insert into activities (owner_id, title, slug, status, copied_from_activity_id)
  values (v_t, 'Other one (copy)', 'vfy129-c1', 'published', o1) returning id into c1;
  -- A second copy, never in a lesson: unit two stays the class's when c1 goes (B5).
  insert into activities (owner_id, title, slug, status, copied_from_activity_id)
  values (v_t, 'Other one (second copy)', 'vfy129-c2', 'published', o1) returning id into c2;
  insert into class_activities (class_id, activity_id, added_by)
  select k, x, v_t from unnest(array[v_k, v_k2]) k, unnest(a || c1 || c2) x;

  -- B1: no list, so whole units (UT-2), in every class.
  select string_agg(unit || ':' || skill_id, ' ' order by unit, skill_id) into v_got from unit_tracker_rows(v_k);
  if v_got is distinct from v_whole then raise exception 'B1 %', v_got; end if;

  -- B2: a list with no activities shows no skills.
  insert into class_lesson (class_id, position, title)
  select v_k, n, 'L' || n from generate_series(1, 4) n;
  select array_agg(id order by position) into l from class_lesson where class_id = v_k;
  if exists (select 1 from unit_tracker_rows(v_k)) then raise exception 'B2'; end if;

  -- B3: only listed skills; one skill in two lessons is one row; the same skill
  -- id in the other owner's unit is not brought in; a consolidation brings none.
  insert into class_lesson_activity (lesson_id, class_id, activity_id, position)
  values (l[1], v_k, a[2], 1), (l[2], v_k, a[2], 1), (l[3], v_k, a[1], 1), (l[3], v_k, a[4], 2);
  select string_agg(unit || ':' || skill_id, ' ' order by unit, skill_id) into v_got from unit_tracker_rows(v_k);
  if v_got is distinct from 'one:s1 one:s2' then raise exception 'B3 %', v_got; end if;

  -- B4: a copy counts as the activity it was copied from.
  insert into class_lesson_activity (lesson_id, class_id, activity_id, position) values (l[4], v_k, c1, 1);
  select string_agg(unit || ':' || skill_id, ' ' order by unit, skill_id) into v_got from unit_tracker_rows(v_k);
  if v_got is distinct from 'one:s1 one:s2 two:s1' then raise exception 'B4 %', v_got; end if;

  -- B5: hiding a listed activity keeps its skill, as it does without a list (H-8).
  update activities set status = 'archived' where id = a[2];
  if not exists (select 1 from unit_tracker_rows(v_k) where skill_id = 's2') then raise exception 'B5'; end if;

  --     A deleted copy brings nothing, though its lesson still points at it.
  update activities set deleted_at = now() where id = c1;
  select string_agg(unit || ':' || skill_id, ' ' order by unit, skill_id) into v_got from unit_tracker_rows(v_k);
  if v_got is distinct from 'one:s1 one:s2' then raise exception 'B5 deleted %', v_got; end if;
  update activities set deleted_at = null where id = c1;

  -- B6: the student's page, the grid and the wording page all follow.
  perform set_config('request.jwt.claims', json_build_object('sub', v_t, 'role', 'authenticated')::text, true);
  j := class_tracker_grid(v_k);
  select string_agg(u ->> 'unit' || ':' || (w ->> 'skill_id'), ' ' order by u ->> 'unit', w ->> 'skill_id') into v_got
    from jsonb_array_elements(j -> 'units') u, jsonb_array_elements(u -> 'rows') w;
  if v_got is distinct from 'one:s1 one:s2 two:s1' or j -> 'units' -> 0 ->> 'codes' is distinct from '["NN"]' then raise exception 'B6 grid %', j; end if;
  select string_agg(u ->> 'unit' || ':' || (w ->> 'skill_id'), ' ' order by u ->> 'unit', w ->> 'skill_id') into v_got
    from jsonb_array_elements(class_unit_tracker(v_k) -> 'units') u, jsonb_array_elements(u -> 'rows') w;
  if v_got is distinct from 'one:s1 one:s2 two:s1' then raise exception 'B6 wording %', v_got; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_s, 'role', 'authenticated')::text, true);
  select string_agg(u ->> 'unit' || ':' || (w ->> 'skill_id'), ' ' order by u ->> 'unit', w ->> 'skill_id') into v_got
    from jsonb_array_elements(my_unit_tracker(v_k) -> 'units') u, jsonb_array_elements(u -> 'rows') w;
  if v_got is distinct from 'one:s1 one:s2 two:s1' then raise exception 'B6 student %', v_got; end if;

  -- B7: another class with the same activities and no list is untouched, and
  -- deleting the list brings whole units back.
  select string_agg(unit || ':' || skill_id, ' ' order by unit, skill_id) into v_got from unit_tracker_rows(v_k2);
  if v_got is distinct from v_whole then raise exception 'B7 other class %', v_got; end if;
  --     Once it has a list of its own, each class reads only its own.
  insert into class_lesson (class_id, position, title) values (v_k2, 1, 'L') returning id into o1;
  insert into class_lesson_activity (lesson_id, class_id, activity_id, position) values (o1, v_k2, a[3], 1);
  select string_agg(k || ':' || skill_id, ' ' order by k, skill_id) into v_got
    from (select 1 as k, skill_id from unit_tracker_rows(v_k) union all select 2, skill_id from unit_tracker_rows(v_k2)) x;
  if v_got is distinct from '1:s1 1:s1 1:s2 2:s3' then raise exception 'B7 own lists %', v_got; end if;
  delete from class_lesson where class_id = v_k;
  select string_agg(unit || ':' || skill_id, ' ' order by unit, skill_id) into v_got from unit_tracker_rows(v_k);
  if v_got is distinct from v_whole then raise exception 'B7 %', v_got; end if;
  raise exception 'EXPECTED ROLLBACK >>> B rows';
end $vfy$;
