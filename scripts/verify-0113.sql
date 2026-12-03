-- verify-0113.sql — the Bank listing flag is not client-writable (migration
-- 0113; TODOS → "Activity Bank follow-ons (0054, 2026-10-07)", first bullet).
-- Run with `pnpm verify:auth --target live|local`.
--
--   §A — posture (catalog only, runs on live): the guard refuses client
--        changes to visibility on INSERT and UPDATE, is still invoker with a
--        pinned search path and no client EXECUTE, and is still attached.
--   §B — behaviour (self-fixturing EXPECTED-ROLLBACK block, local only): a
--        forged `visibility` write by the owner is refused, on UPDATE and on
--        INSERT; a plain INSERT still works; and the curator RPC,
--        set_activity_listing, still lists and unlists — called AS a client
--        role, which is what proves the definer path passes the guard.

-- @section A-posture
-- @expect-rows
select 'guard_refuses_client_visibility',
       (select pg_get_functiondef(p.oid) like '%new.visibility is distinct from ''private''::activity_visibility%'
               and pg_get_functiondef(p.oid) like '%new.visibility is distinct from old.visibility%'
          from pg_proc p where p.proname = 'activities_provenance_guard'),
       'INSERT must be private; UPDATE may not change it (client roles only)';
select 'guard_invoker_pinned_not_client_callable',
       exists (select 1 from pg_proc p
                where p.proname = 'activities_provenance_guard'
                  and not p.prosecdef
                  and p.proconfig @> array['search_path=public']
                  and not has_function_privilege('authenticated', p.oid, 'execute')
                  and not has_function_privilege('anon', p.oid, 'execute')),
       'invoker (current_user is the caller), search_path pinned, no client EXECUTE';
select 'guard_attached_insert_and_update',
       exists (select 1 from pg_trigger t
                where t.tgrelid = 'public.activities'::regclass
                  and t.tgname = 'activities_provenance_guard'
                  and not t.tgisinternal and t.tgenabled = 'O'
                  and pg_get_triggerdef(t.oid) like '%BEFORE INSERT OR UPDATE ON public.activities FOR EACH ROW%'),
       'BEFORE INSERT OR UPDATE on activities, each row, enabled';
select 'listing_rpc_is_definer',
       exists (select 1 from pg_proc p
                where p.proname = 'set_activity_listing' and p.prosecdef),
       'set_activity_listing runs as its owner, so the guard lets the curator path through';

-- @section B-behavioral
-- @local-only (builds a lister and an activity)
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_t       uuid := gen_random_uuid();
  v_doc     jsonb := '{"schemaVersion":2,"meta":{"title":"vfy","course":"Y7","activityType":"worksheet"},"sections":[]}'::jsonb;
  v_a       uuid;
  v_b       uuid;
  v_vis     text;
  v_raised  boolean;
  n         integer := 0;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  values (v_t, 'vfy0113-t@vfy0113.example', '{}'::jsonb);
  -- An allowlisted lister: the strongest client there is, so a refusal here
  -- is the guard's, not is_bank_lister's.
  update users set role = 'teacher', teacher_caps_exempt = true where id = v_t;
  insert into activities (owner_id, title, slug, course, draft_content)
  values (v_t, 'vfy a', 'vfy-0113-a', 'Y7', v_doc) returning id into v_a;
  perform set_config('request.jwt.claims', json_build_object('sub', v_t, 'role', 'authenticated')::text, true);
  perform publish_activity(v_a);

  -- B1 a forged UPDATE of visibility, by the owner, is refused
  v_raised := false;
  execute 'set local role authenticated';
  begin
    update activities set visibility = 'public' where id = v_a;
  exception when others then
    v_raised := sqlerrm like 'visibility is not client-writable%';
  end;
  execute 'reset role';
  if not v_raised then raise exception 'FAIL B1: a client UPDATE of visibility was not refused'; end if;
  select visibility::text into v_vis from activities where id = v_a;
  if v_vis <> 'private' then raise exception 'FAIL B1: visibility is %', v_vis; end if;
  n := n + 1;

  -- B2 a forged INSERT naming visibility is refused; a plain one still works
  v_raised := false;
  execute 'set local role authenticated';
  begin
    insert into activities (owner_id, title, slug, course, draft_content, visibility)
    values (v_t, 'vfy b', 'vfy-0113-b', 'Y7', v_doc, 'public');
  exception when others then
    v_raised := sqlerrm like 'visibility is not client-writable%';
  end;
  insert into activities (owner_id, title, slug, course, draft_content)
  values (v_t, 'vfy c', 'vfy-0113-c', 'Y7', v_doc) returning id into v_b;
  execute 'reset role';
  if not v_raised then raise exception 'FAIL B2: a client INSERT with visibility public was not refused'; end if;
  if v_b is null then raise exception 'FAIL B2: a plain client INSERT was refused'; end if;
  n := n + 1;

  -- B3 the curator RPC still lists and unlists, called as the client role
  execute 'set local role authenticated';
  v_vis := set_activity_listing(v_a, true);
  execute 'reset role';
  if v_vis <> 'public' or (select visibility::text from activities where id = v_a) <> 'public' then
    raise exception 'FAIL B3: set_activity_listing did not list (%)', v_vis;
  end if;
  execute 'set local role authenticated';
  v_vis := set_activity_listing(v_a, false);
  execute 'reset role';
  if v_vis <> 'private' or (select visibility::text from activities where id = v_a) <> 'private' then
    raise exception 'FAIL B3: set_activity_listing did not unlist (%)', v_vis;
  end if;
  n := n + 1;

  raise exception 'EXPECTED ROLLBACK (% checks passed)', n;
end
$vfy$;
