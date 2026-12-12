-- =============================================================================
-- 0128_class_lessons.sql — a class's ordered lesson list, the student's "Next
-- up", and check-ins (docs/design/numeracy-lesson-list.md, NL-1…NL-7 and NL-10,
-- ruled by the author 2026-12-12/13; NL-6 provisional on the HoD)
-- -----------------------------------------------------------------------------
--   §A  class_lesson, class_lesson_activity — teacher-written, no student data
--   §B  class_lesson_mark — STUDENT DATA: a student's tick, and the teacher's
--       "Checked in" / "Not yet"
--   §C  class_lesson_states — the ONE place "finished" and "done" are decided
--   §D  reads: class_lessons, class_check_ins (teacher); my_class_lessons,
--       my_next_lessons (student)
--   §E  teacher writes: add / update / delete / reorder lessons, set a lesson's
--       activities, copy a list, record a check-in
--   §F  the student's one write: set_lesson_tick
--   §G  grants
--
-- NOTHING HERE GATES ANYTHING (NL-3, NL-6a). Published still means open (OV-9)
-- and order is still a suggestion (PA-6). A check-in holds "Next up", never a
-- lesson: no function that serves an activity reads these tables.
--
-- "Finished" for an activity is Home's own rule (isFinished / progressLabel in
-- lib/classActivities.ts), restated in SQL: on the current version every section
-- checked; or, with the current version untouched, done on an earlier one. It is
-- worked out on each read and never stored.
--
-- AUDIT: every teacher write leaves a class.update row. A student's tick does
-- not (0090's ST-13 reasoning): the row itself says who and when.
--
-- PERSONAL DATA: adds class_lesson_mark. data-map.md and retention-policy.md
-- change in this commit. No free text about a student (NL-7).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- A. The list
-- -----------------------------------------------------------------------------
create table class_lesson (
  id          uuid primary key default gen_random_uuid(),
  class_id    uuid not null references classes(id) on delete cascade,
  position    integer not null check (position >= 1),
  -- The school's own name for it ("9", "MC1"). May be blank.
  label       text not null default '' check (length(label) <= 12),
  title       text not null check (length(btrim(title)) between 1 and 120),
  -- Where the work is, when it isn't on the platform ("Workbook p19").
  source_line text check (length(source_line) between 1 and 200),
  check_in    boolean not null default false,
  created_at  timestamptz not null default now(),
  -- The target class_lesson_activity points at, so a lesson's activities can
  -- only ever be its own class's.
  unique (id, class_id)
);
create index class_lesson_class_idx on class_lesson (class_id, position);

comment on table class_lesson is
  'One lesson in a class''s ordered list (0128, NL-1). Teacher-written, in the school''s wording, names no person. Written only by the audited functions in 0128.';

create table class_lesson_activity (
  lesson_id   uuid not null,
  class_id    uuid not null,
  activity_id uuid not null,
  position    integer not null check (position >= 1),
  primary key (lesson_id, activity_id),
  foreign key (lesson_id, class_id) references class_lesson (id, class_id) on delete cascade,
  -- Removing an activity from the class takes it out of its lessons.
  foreign key (class_id, activity_id)
    references class_activities (class_id, activity_id) on delete cascade
);
create index class_lesson_activity_class_idx on class_lesson_activity (class_id, activity_id);
create index class_lesson_activity_lesson_idx on class_lesson_activity (lesson_id, class_id);

comment on table class_lesson_activity is
  'Which of the class''s activities a lesson holds, in order (0128, NL-1). An activity may sit in several lessons.';

-- -----------------------------------------------------------------------------
-- B. Marks — student data
-- -----------------------------------------------------------------------------
create table class_lesson_mark (
  lesson_id  uuid not null references class_lesson(id) on delete cascade,
  student_id uuid not null references users(id) on delete cascade,
  -- 'ticked' is the student's word; the other two are the teacher's.
  kind       text not null check (kind in ('ticked', 'checked_in', 'not_yet')),
  -- SET NULL, so a teacher's account purge never takes a student's row with it.
  marked_by  uuid references users(id) on delete set null,
  marked_at  timestamptz not null default now(),
  primary key (lesson_id, student_id, kind)
);
-- A check-in is either recorded or "not yet", never both.
create unique index class_lesson_mark_check_in_idx
  on class_lesson_mark (lesson_id, student_id) where kind <> 'ticked';
create index class_lesson_mark_student_idx on class_lesson_mark (student_id);
create index class_lesson_mark_marked_by_idx on class_lesson_mark (marked_by);

comment on table class_lesson_mark is
  'A student''s own "I''ve done this" tick on a lesson with no activity, and the teacher''s "Checked in" / "Not yet" (0128, NL-5, NL-7). No free text. Written only by set_lesson_tick and set_lesson_check_in.';

alter table class_lesson          enable row level security;
alter table class_lesson          force  row level security;
alter table class_lesson_activity enable row level security;
alter table class_lesson_activity force  row level security;
alter table class_lesson_mark     enable row level security;
alter table class_lesson_mark     force  row level security;
-- No policies and no client grants: the functions below are the only doors.
grant select, insert, update, delete on class_lesson          to service_role;
grant select, insert, update, delete on class_lesson_activity to service_role;
grant select, insert, update, delete on class_lesson_mark     to service_role;

-- -----------------------------------------------------------------------------
-- C. The one rule
-- -----------------------------------------------------------------------------
-- One row per live member (or the one student asked for) per lesson. Trusts its
-- caller, so no client may call it.
--   open_count  activities in the lesson a student can open (NL-4)
--   ticked      the student ticked it
--   checked     every open activity is finished, and there is at least one
--   work_done   ticked or checked (a tick keeps counting, NL-5)
--   finished_at when the work was finished; null until it is
--   state       open | not_yet | ready | done. Only a check-in lesson is ever
--               not_yet or ready; its work alone never makes it done.
create or replace function class_lesson_states(p_class_id uuid, p_student_id uuid default null)
returns table (
  student_id  uuid,
  lesson_id   uuid,
  ord         integer,
  open_count  integer,
  ticked      boolean,
  checked     boolean,
  work_done   boolean,
  finished_at timestamptz,
  state       text
)
language sql
stable
security definer
set search_path = public
as $$
  with members as materialized (
    select m.student_id from class_members m
     where m.class_id = p_class_id and m.removed_at is null
       and (p_student_id is null or m.student_id = p_student_id)
  ), lessons as materialized (
    select l.id, l.check_in, l.position from class_lesson l where l.class_id = p_class_id
  ), items as materialized (
    select la.lesson_id, la.activity_id, a.current_version_id
      from class_lesson_activity la
      join activities a on a.id = la.activity_id
     where la.class_id = p_class_id and class_plan_visible(la.activity_id)
  ), acts as materialized (
    select distinct i.activity_id, i.current_version_id from items i
  ), sections as (
    select sc.student_id, sc.activity_id, sc.activity_version_id, sc.section_id,
           min(sc.created_at) as first_at
      from section_checks sc
      join acts    on acts.activity_id = sc.activity_id
      join members on members.student_id = sc.student_id
     group by 1, 2, 3, 4
  ), totals as (
    -- The latest total the server wrote for that version, as Home reads it.
    select distinct on (sc.student_id, sc.activity_version_id)
           sc.student_id, sc.activity_version_id, sc.section_total
      from section_checks sc
      join acts    on acts.activity_id = sc.activity_id
      join members on members.student_id = sc.student_id
     where sc.section_total is not null
     order by sc.student_id, sc.activity_version_id, sc.created_at desc
  ), versions as (
    select s.student_id, s.activity_id,
           s.activity_version_id = acts.current_version_id as is_current,
           coalesce(count(*) >= max(t.section_total), false) as done,
           max(s.first_at) as done_at
      from sections s
      join acts on acts.activity_id = s.activity_id
      left join totals t on t.student_id = s.student_id
                        and t.activity_version_id = s.activity_version_id
     group by s.student_id, s.activity_id, s.activity_version_id, acts.current_version_id
  ), finished as materialized (
    -- A student who has started the current version is judged by it alone.
    select v.student_id, v.activity_id, min(v.done_at) as done_at
      from versions v
     where v.done
       and (v.is_current or not exists (
             select 1 from versions c
              where c.student_id = v.student_id and c.activity_id = v.activity_id and c.is_current))
     group by v.student_id, v.activity_id
  ), work as (
    select m.student_id, l.id as lesson_id, l.position, l.check_in,
           count(i.activity_id)::integer as open_count,
           count(i.activity_id) > 0 and count(i.activity_id) = count(f.activity_id) as checked,
           max(f.done_at) as checked_at
      from members m
      cross join lessons l
      left join items i    on i.lesson_id = l.id
      left join finished f on f.activity_id = i.activity_id and f.student_id = m.student_id
     group by m.student_id, l.id, l.position, l.check_in
  )
  select w.student_id, w.lesson_id,
         row_number() over (partition by w.student_id order by w.position, w.lesson_id)::integer,
         w.open_count, tick.student_id is not null, w.checked,
         w.checked or tick.student_id is not null,
         case when w.checked and tick.student_id is not null then least(w.checked_at, tick.marked_at)
              when w.checked then w.checked_at
              else tick.marked_at end,
         case when w.check_in and ci.kind = 'checked_in' then 'done'
              when w.check_in and ci.kind = 'not_yet'    then 'not_yet'
              when not (w.checked or tick.student_id is not null) then 'open'
              when w.check_in then 'ready'
              else 'done' end
    from work w
    left join class_lesson_mark tick on tick.lesson_id = w.lesson_id
                                    and tick.student_id = w.student_id and tick.kind = 'ticked'
    left join class_lesson_mark ci   on ci.lesson_id = w.lesson_id
                                    and ci.student_id = w.student_id and ci.kind <> 'ticked';
$$;
revoke execute on function class_lesson_states(uuid, uuid) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- D. Reads
-- -----------------------------------------------------------------------------
-- The teacher's list. `ticked` is counted apart from `done` (NL-5): a tick is
-- the student's word, and the page must never call it checked work.
create or replace function class_lessons(p_class_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_out jsonb;
begin
  if auth.uid() is null or p_class_id is null or not is_class_teacher(p_class_id) then
    raise exception 'not_class_teacher' using errcode = '42501';
  end if;
  with counts as materialized (
    select s.lesson_id,
           count(*) filter (where s.state = 'done' and (l.check_in or s.checked))::integer as done,
           count(*) filter (where s.state = 'done' and not l.check_in and not s.checked)::integer as ticked
      from class_lesson_states(p_class_id) s
      join class_lesson l on l.id = s.lesson_id
     group by s.lesson_id
  )
  select jsonb_build_object(
    'students', (select count(*) from class_members m
                  where m.class_id = p_class_id and m.removed_at is null),
    'lessons', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', l.id, 'label', l.label, 'title', l.title,
               'source_line', l.source_line, 'check_in', l.check_in,
               'done', coalesce(c.done, 0), 'ticked', coalesce(c.ticked, 0),
               -- Student marks a delete would take with it.
               'marks', (select count(distinct k.student_id) from class_lesson_mark k where k.lesson_id = l.id),
               'activities', coalesce((
                 select jsonb_agg(jsonb_build_object('activity_id', a.id, 'title', a.title,
                                                     'available', class_plan_visible(a.id))
                                  order by la.position, a.id)
                   from class_lesson_activity la join activities a on a.id = la.activity_id
                  where la.lesson_id = l.id), '[]'::jsonb))
             order by l.position, l.id)
        from class_lesson l left join counts c on c.lesson_id = l.id
       where l.class_id = p_class_id), '[]'::jsonb))
  into v_out;
  return v_out;
end;
$$;

-- Check-ins (NL-7): every live student against every check-in lesson. The page
-- builds "Ready to check in" from it, and can check in a student who did the
-- check on paper. `activity_id` is the lesson's first open activity, for the
-- link to that student's answers.
create or replace function class_check_ins(p_class_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_out jsonb;
begin
  if auth.uid() is null or p_class_id is null or not is_class_teacher(p_class_id) then
    raise exception 'not_class_teacher' using errcode = '42501';
  end if;
  -- The page polls this; a class with no check-in lesson costs one lookup.
  if not exists (select 1 from class_lesson where class_id = p_class_id and check_in) then
    return jsonb_build_object('lessons', '[]'::jsonb, 'rows', '[]'::jsonb);
  end if;
  select jsonb_build_object(
    'lessons', (
      select jsonb_agg(jsonb_build_object('id', l.id, 'label', l.label, 'title', l.title,
               'activity_id', (select la.activity_id from class_lesson_activity la
                                where la.lesson_id = l.id and class_plan_visible(la.activity_id)
                                order by la.position, la.activity_id limit 1))
             order by l.position, l.id)
        from class_lesson l where l.class_id = p_class_id and l.check_in),
    'rows', coalesce((
      select jsonb_agg(jsonb_build_object('lesson_id', s.lesson_id, 'student_id', s.student_id,
               'name', n.name, 'state', s.state, 'finished_at', s.finished_at)
             order by s.ord, lower(n.name), s.student_id)
        from class_lesson_states(p_class_id) s
        join class_lesson l on l.id = s.lesson_id and l.check_in
        join lateral (select coalesce(nullif(btrim(u.display_name), ''), u.email, 'Unknown') as name
                        from users u where u.id = s.student_id) n on true), '[]'::jsonb))
  into v_out;
  return v_out;
end;
$$;

-- The student's list (NL-10). `next_id` is the first lesson not done (NL-3).
-- Says what is done, never what is late.
create or replace function my_class_lessons(p_class_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_out jsonb;
begin
  if v_uid is null or p_class_id is null or not is_class_member(p_class_id) then
    raise exception 'Not available' using errcode = '42501';
  end if;
  with states as materialized (
    select * from class_lesson_states(p_class_id, v_uid)
  )
  select jsonb_build_object(
    'class_name', (select name from classes where id = p_class_id),
    'next_id', (select s.lesson_id from states s where s.state <> 'done' order by s.ord limit 1),
    'lessons', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', l.id, 'label', l.label, 'title', l.title, 'source_line', l.source_line,
               'check_in', l.check_in, 'state', s.state, 'ticked', s.ticked,
               'can_tick', s.open_count = 0,
               'activities', coalesce((
                 select jsonb_agg(jsonb_build_object('activity_id', a.id, 'title', a.title)
                                  order by la.position, a.id)
                   from class_lesson_activity la join activities a on a.id = la.activity_id
                  where la.lesson_id = l.id and class_plan_visible(a.id)), '[]'::jsonb))
             order by s.ord)
        from states s join class_lesson l on l.id = s.lesson_id), '[]'::jsonb))
  into v_out;
  return v_out;
end;
$$;

-- Home's one row per class that has a list, in one round trip. `next` is null
-- when everything is done. `activity_ids` are the activities the list already
-- shows, so Home doesn't list them twice.
create or replace function my_next_lessons()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'class_id', k.class_id,
           'next', (select jsonb_build_object('id', l.id, 'label', l.label, 'title', l.title, 'state', s.state)
                      from class_lesson_states(k.class_id, auth.uid()) s
                      join class_lesson l on l.id = s.lesson_id
                     where s.state <> 'done' order by s.ord limit 1),
           'activity_ids', coalesce((select jsonb_agg(distinct la.activity_id)
                                       from class_lesson_activity la
                                      where la.class_id = k.class_id
                                        and class_plan_visible(la.activity_id)), '[]'::jsonb))
           order by k.class_id), '[]'::jsonb)
    from (select m.class_id from class_members m
           where m.student_id = auth.uid() and m.removed_at is null
             and class_is_open(m.class_id)
             and exists (select 1 from class_lesson l where l.class_id = m.class_id)) k;
$$;

-- -----------------------------------------------------------------------------
-- E. Teacher writes. Each returns the list as it now stands.
-- -----------------------------------------------------------------------------
-- Every one starts here: the caller's class, locked so positions and the cap
-- hold (`no key update` doesn't block a student joining).
create or replace function class_lesson_begin(p_class_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or p_class_id is null or not is_class_teacher(p_class_id) then
    raise exception 'not_class_teacher' using errcode = '42501';
  end if;
  perform 1 from classes where id = p_class_id and deleted_at is null for no key update;
end;
$$;
revoke execute on function class_lesson_begin(uuid) from public, anon, authenticated;

create or replace function class_lesson_audit(p_class_id uuid, p_op text, p_more jsonb default '{}'::jsonb)
returns void
language sql
volatile
security definer
set search_path = public
as $$
  insert into audit_log (actor_id, action, target_type, target_id, metadata)
  values (auth.uid(), 'class.update', 'class', p_class_id, jsonb_build_object('op', p_op) || p_more);
$$;
revoke execute on function class_lesson_audit(uuid, text, jsonb) from public, anon, authenticated;

-- Add one or many at the end (the paste box and the Add button share it).
-- All or none. p_lessons: [{label, title, source_line, check_in}].
create or replace function add_class_lessons(p_class_id uuid, p_lessons jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_have integer;
  v_last integer;
  v_n    integer;
begin
  perform class_lesson_begin(p_class_id);
  if p_lessons is null or jsonb_typeof(p_lessons) <> 'array' or jsonb_array_length(p_lessons) = 0 then
    raise exception 'no_lessons';
  end if;
  v_n := jsonb_array_length(p_lessons);
  select count(*), coalesce(max(position), 0) into v_have, v_last
    from class_lesson where class_id = p_class_id;
  if v_have + v_n > 100 then
    raise exception 'too_many_lessons';
  end if;
  insert into class_lesson (class_id, position, label, title, source_line, check_in)
  select p_class_id, v_last + x.n::integer,
         btrim(coalesce(x.j ->> 'label', '')),
         btrim(coalesce(x.j ->> 'title', '')),
         nullif(btrim(coalesce(x.j ->> 'source_line', '')), ''),
         coalesce((x.j ->> 'check_in')::boolean, false)
    from jsonb_array_elements(p_lessons) with ordinality x(j, n);
  perform class_lesson_audit(p_class_id, 'lessons_add', jsonb_build_object('count', v_n));
  return class_lessons(p_class_id);
end;
$$;

create or replace function update_class_lesson(p_lesson_id uuid, p_label text, p_title text,
                                               p_source_line text, p_check_in boolean)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_class uuid;
begin
  select class_id into v_class from class_lesson where id = p_lesson_id;
  perform class_lesson_begin(v_class);
  update class_lesson
     set label = btrim(coalesce(p_label, '')), title = btrim(coalesce(p_title, '')),
         source_line = nullif(btrim(coalesce(p_source_line, '')), ''),
         check_in = coalesce(p_check_in, false)
   where id = p_lesson_id;
  perform class_lesson_audit(v_class, 'lesson_edit', jsonb_build_object('lesson_id', p_lesson_id));
  return class_lessons(v_class);
end;
$$;

-- Takes the lesson's ticks and check-ins with it; the page says so first. Its
-- activities stay in the class.
create or replace function delete_class_lesson(p_lesson_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_class uuid;
begin
  select class_id into v_class from class_lesson where id = p_lesson_id;
  perform class_lesson_begin(v_class);
  delete from class_lesson where id = p_lesson_id;
  perform class_lesson_audit(v_class, 'lesson_delete', jsonb_build_object('lesson_id', p_lesson_id));
  return class_lessons(v_class);
end;
$$;

-- The ids must be exactly the class's lessons, so a stale screen drops nothing.
create or replace function reorder_class_lessons(p_class_id uuid, p_lesson_ids uuid[])
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  perform class_lesson_begin(p_class_id);
  if p_lesson_ids is null
     or cardinality(p_lesson_ids) <> (select count(distinct x) from unnest(p_lesson_ids) x)
     or (select coalesce(array_agg(id order by id), '{}') from class_lesson where class_id = p_class_id)
        is distinct from
        (select coalesce(array_agg(x order by x), '{}') from unnest(p_lesson_ids) x) then
    raise exception 'reorder_mismatch';
  end if;
  update class_lesson l set position = o.n
    from unnest(p_lesson_ids) with ordinality o(id, n)
   where l.id = o.id and l.class_id = p_class_id and l.position is distinct from o.n;
  if found then
    perform class_lesson_audit(p_class_id, 'lessons_reorder');
  end if;
  return class_lessons(p_class_id);
end;
$$;

-- A lesson's activities, whole and in order (NL-2). One not yet in the class is
-- added to it through share_activity_to_class, so its rules and its audit row
-- apply. One already in the lesson may stay even if students can't open it now.
create or replace function set_lesson_activities(p_lesson_id uuid, p_activity_ids uuid[])
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_class uuid;
  v_id    uuid;
  v_ids   uuid[] := coalesce(p_activity_ids, '{}');
begin
  select class_id into v_class from class_lesson where id = p_lesson_id;
  perform class_lesson_begin(v_class);
  if cardinality(v_ids) > 12 then
    raise exception 'too_many_activities';
  end if;
  if cardinality(v_ids) <> (select count(distinct x) from unnest(v_ids) x) then
    raise exception 'duplicate_activity';
  end if;
  foreach v_id in array v_ids loop
    if not exists (select 1 from class_lesson_activity
                    where lesson_id = p_lesson_id and activity_id = v_id) then
      perform share_activity_to_class(v_class, v_id);
    end if;
  end loop;
  delete from class_lesson_activity
   where lesson_id = p_lesson_id and activity_id <> all (v_ids);
  insert into class_lesson_activity (lesson_id, class_id, activity_id, position)
  select p_lesson_id, v_class, o.id, o.n from unnest(v_ids) with ordinality o(id, n)
  on conflict (lesson_id, activity_id) do update set position = excluded.position;
  perform class_lesson_audit(v_class, 'lesson_activities',
                             jsonb_build_object('lesson_id', p_lesson_id, 'count', cardinality(v_ids)));
  return class_lessons(v_class);
end;
$$;

-- Copy a list into a class that has none (NL-2). Marks are never copied. An
-- activity students can't open now is left out rather than refused.
create or replace function copy_class_lessons(p_from_class_id uuid, p_to_class_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_l   record;
  v_new uuid;
  v_a   record;
  v_n   integer := 0;
begin
  perform class_lesson_begin(p_to_class_id);
  if p_from_class_id is null or not is_class_teacher(p_from_class_id) then
    raise exception 'not_class_teacher' using errcode = '42501';
  end if;
  if exists (select 1 from class_lesson where class_id = p_to_class_id) then
    raise exception 'list_not_empty';
  end if;
  for v_l in select * from class_lesson where class_id = p_from_class_id order by position, id loop
    v_n := v_n + 1;
    insert into class_lesson (class_id, position, label, title, source_line, check_in)
    values (p_to_class_id, v_n, v_l.label, v_l.title, v_l.source_line, v_l.check_in)
    returning id into v_new;
    for v_a in select activity_id, position from class_lesson_activity
                where lesson_id = v_l.id and class_plan_visible(activity_id) order by position loop
      perform share_activity_to_class(p_to_class_id, v_a.activity_id);
      insert into class_lesson_activity (lesson_id, class_id, activity_id, position)
      values (v_new, p_to_class_id, v_a.activity_id, v_a.position);
    end loop;
  end loop;
  if v_n = 0 then
    raise exception 'no_lessons';
  end if;
  perform class_lesson_audit(p_to_class_id, 'lessons_copy',
                             jsonb_build_object('from_class_id', p_from_class_id, 'count', v_n));
  return class_lessons(p_to_class_id);
end;
$$;

-- "Checked in", "Not yet", or undo (null) — NL-7. Works for a student who did
-- the check on paper, so it never asks whether the work is finished.
create or replace function set_lesson_check_in(p_lesson_id uuid, p_student_id uuid, p_mark text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_class uuid;
  v_check boolean;
begin
  select class_id, check_in into v_class, v_check from class_lesson where id = p_lesson_id;
  perform class_lesson_begin(v_class);
  if p_mark is not null and p_mark not in ('checked_in', 'not_yet') then
    raise exception 'bad_mark';
  end if;
  if not v_check then
    raise exception 'not_a_check_in';
  end if;
  if not exists (select 1 from class_members
                  where class_id = v_class and student_id = p_student_id and removed_at is null) then
    raise exception 'not_in_class';
  end if;
  -- The same button twice is a success with nothing written.
  if p_mark is not distinct from (select kind from class_lesson_mark
                                   where lesson_id = p_lesson_id and student_id = p_student_id
                                     and kind <> 'ticked') then
    return class_check_ins(v_class);
  end if;
  delete from class_lesson_mark
   where lesson_id = p_lesson_id and student_id = p_student_id and kind <> 'ticked';
  if p_mark is not null then
    insert into class_lesson_mark (lesson_id, student_id, kind, marked_by)
    values (p_lesson_id, p_student_id, p_mark, auth.uid());
  end if;
  perform class_lesson_audit(v_class, 'lesson_check_in',
                             jsonb_build_object('lesson_id', p_lesson_id, 'student_id', p_student_id,
                                                'mark', p_mark));
  return class_check_ins(v_class);
end;
$$;

-- -----------------------------------------------------------------------------
-- F. The student's tick (NL-5)
-- -----------------------------------------------------------------------------
-- Their own, in a class they are in now, on a lesson with nothing to open. An
-- existing tick can always be taken off.
create or replace function set_lesson_tick(p_lesson_id uuid, p_on boolean)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_class uuid;
begin
  select class_id into v_class from class_lesson where id = p_lesson_id;
  if v_uid is null or v_class is null or p_on is null or not is_class_member(v_class) then
    raise exception 'Not available' using errcode = '42501';
  end if;
  if p_on then
    if exists (select 1 from class_lesson_activity
                where lesson_id = p_lesson_id and class_plan_visible(activity_id)) then
      raise exception 'has_activities';
    end if;
    insert into class_lesson_mark (lesson_id, student_id, kind, marked_by)
    values (p_lesson_id, v_uid, 'ticked', v_uid)
    on conflict (lesson_id, student_id, kind) do nothing;
  else
    delete from class_lesson_mark
     where lesson_id = p_lesson_id and student_id = v_uid and kind = 'ticked';
  end if;
  return my_class_lessons(v_class);
end;
$$;

-- -----------------------------------------------------------------------------
-- G. Grants
-- -----------------------------------------------------------------------------
revoke execute on function class_lessons(uuid)                                     from public, anon;
revoke execute on function class_check_ins(uuid)                                   from public, anon;
revoke execute on function my_class_lessons(uuid)                                  from public, anon;
revoke execute on function my_next_lessons()                                       from public, anon;
revoke execute on function add_class_lessons(uuid, jsonb)                          from public, anon;
revoke execute on function update_class_lesson(uuid, text, text, text, boolean)    from public, anon;
revoke execute on function delete_class_lesson(uuid)                               from public, anon;
revoke execute on function reorder_class_lessons(uuid, uuid[])                     from public, anon;
revoke execute on function set_lesson_activities(uuid, uuid[])                     from public, anon;
revoke execute on function copy_class_lessons(uuid, uuid)                          from public, anon;
revoke execute on function set_lesson_check_in(uuid, uuid, text)                   from public, anon;
revoke execute on function set_lesson_tick(uuid, boolean)                          from public, anon;
grant execute on function class_lessons(uuid)                                      to authenticated;
grant execute on function class_check_ins(uuid)                                    to authenticated;
grant execute on function my_class_lessons(uuid)                                   to authenticated;
grant execute on function my_next_lessons()                                        to authenticated;
grant execute on function add_class_lessons(uuid, jsonb)                           to authenticated;
grant execute on function update_class_lesson(uuid, text, text, text, boolean)     to authenticated;
grant execute on function delete_class_lesson(uuid)                                to authenticated;
grant execute on function reorder_class_lessons(uuid, uuid[])                      to authenticated;
grant execute on function set_lesson_activities(uuid, uuid[])                      to authenticated;
grant execute on function copy_class_lessons(uuid, uuid)                           to authenticated;
grant execute on function set_lesson_check_in(uuid, uuid, text)                    to authenticated;
grant execute on function set_lesson_tick(uuid, boolean)                           to authenticated;

-- =============================================================================
-- Verification: scripts/verify-0128.sql (registered in the verify-runner set).
-- =============================================================================
