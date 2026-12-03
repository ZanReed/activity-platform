-- =============================================================================
-- 0113_activity_visibility_guard.sql — the Bank listing flag is no longer
-- client-writable (TODOS → "Activity Bank follow-ons (0054, 2026-10-07)",
-- first bullet; chain-hook eng review 2026-10-08, outside voice #3, D6)
-- -----------------------------------------------------------------------------
-- `activities.visibility` is the Activity Bank's listing flag: list_bank
-- shows a row when it is 'public' (0055). set_activity_listing (0055) is the
-- only intended writer, and it enforces BK-3/BK-12: only an allowlisted
-- lister (is_bank_lister), never a Bank copy, only a published, free,
-- non-assessment activity. But the activities UPDATE policy is row-level only
-- (0013), so a teacher could skip every one of those rules by writing
-- `visibility = 'public'` on their own row directly over PostgREST.
--
-- The fix is the D4 client-role guard that already protects the provenance
-- columns (0057, widened in 0066): restated here from 0066's body, unchanged,
-- plus one more column. A CLIENT role (authenticated, anon) may not insert a
-- row whose visibility is anything but the default 'private', nor change it.
--
-- WHY THE CURATOR PATH STILL WORKS: set_activity_listing and
-- copy_bank_activity are SECURITY DEFINER functions owned by postgres, so
-- inside them current_user is postgres and the guard lets the write through,
-- exactly as it already does for copy_bank_activity's provenance columns. The
-- batch importer runs as service_role, also not a client role. No app code
-- writes visibility directly (Activities.tsx calls set_activity_listing).
--
-- NOT PERSONAL DATA: no column, table or retention change.
-- Verification: scripts/verify-0113.sql (and re-run verify-0054, -0055,
-- -0057, -0066).
-- =============================================================================

create or replace function activities_provenance_guard()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      if new.copied_from_activity_id is not null or new.copied_from_version_id is not null then
        raise exception 'copied_from_activity_id / copied_from_version_id are not client-writable';
      end if;
      if new.primary_skill is not null then
        raise exception 'primary_skill is not client-writable';
      end if;
      if new.consolidates_chain is not null then
        raise exception 'consolidates_chain is not client-writable';
      end if;
      if new.visibility is distinct from 'private'::activity_visibility then
        raise exception 'visibility is not client-writable (list through set_activity_listing)';
      end if;
    else
      if new.copied_from_activity_id is distinct from old.copied_from_activity_id
         or new.copied_from_version_id is distinct from old.copied_from_version_id then
        raise exception 'copied_from_activity_id / copied_from_version_id are not client-writable';
      end if;
      if new.primary_skill is distinct from old.primary_skill then
        raise exception 'primary_skill is not client-writable';
      end if;
      if new.consolidates_chain is distinct from old.consolidates_chain then
        raise exception 'consolidates_chain is not client-writable';
      end if;
      if new.visibility is distinct from old.visibility then
        raise exception 'visibility is not client-writable (list through set_activity_listing)';
      end if;
    end if;
  end if;
  return new;
end;
$$;

-- CREATE OR REPLACE keeps 0057's grants; restated so the posture is visible
-- here (verify-0057 §A pins it).
revoke execute on function activities_provenance_guard() from public, anon, authenticated;
