# Pause-point video (D64, D73) — design pass

> **Doc status (checked 2026-11-30): PARTLY SHIPPED.** Slices 1–3 are live with `video_clearance` off; turning it on waits on the VP-8 checklist in TODOS, and YouTube is unproven until a real clip. Read it as the design record: where it and the code differ, the code wins, and STATE.md says what is live now.

**Status:** ALL RULED by the author 2026-11-02: VP-1…VP-13 as written, after the curriculum side's C-176 revisions (answering B-229). Each item keeps its recommendation text; read "Recommend" as the ruling. The author also confirmed D64's clip-length change directly. No code yet.
**Source:** the curriculum side's D64 and D73, ratified 2026-10-21 (C-152, answered in B-198).
**Order:** fourth in the D64–D68 queue, after D68, D65 and D67 (re-ruled 2026-10-31, C-171).

## What D64 and D73 ask for (their rulings, our paraphrase)

- **Scope:** catch-up after absence, late joiners, revision before a unit test, the Y10 spiral. Never first teaching, Exceeding content or the hook.
- **Hosting:** Zan records. The video lives outside the platform and is embedded. YouTube unlisted is assumed, and a switch of host should cost nothing.
- **Pause points:** at authored times the video stops until the student answers an item the activity already has: its faded beat, in order.
- **Wrong answers:** show the item's existing misconception feedback and offer "rewind to m:ss".
- **First tries:** recorded against the skill, and they feed the struggling rule.
- **Staleness:** if the activity's worked beat changes, the teacher sees the video as stale and it isn't silently served.
- **Device:** phone-first, captions on.
- **D73:** build the player and record the clips now. Students see a video only after the school clears how it is hosted.

## What already exists (re-derived 2026-11-02, P10)

| Need | Today | What it means here |
|---|---|---|
| Any video or embed | Nothing, and no CSP in `_headers` to widen | All new. An iframe would load today with no header change. |
| The faded beat | 17 of the 21 catalogue files have **three** ```faded fences; 801's four have one | **B-198's lean was wrong.** It said pause points would name step letters. Real files have no step letters, and their fade is three separate blocks. |
| Per-item checking | None. `check-activity` grades a whole section, or one practice slot | A pause needs a new check mode. |
| Answers on the page | The viewer's answer store, restored per section | A pause can use the block already on the page, with no copy of the item. |
| The struggling rule | `mixed_recent` reads `mixed_attempts` only; the teacher panel and the tracker both read it | Rule 7 changes one function, and four readers see the result. |
| Who sees what | `get-activity` serves one cached copy per version, for any signed-in user. Raw versions are owner-only (`can_read_activity`, read live 2026-11-02) | The cached copy can't differ by role, but it can leave the URL out for everyone and a separate read can hand it over (VP-7). |
| Shell budget | StudentViewer is eager, at 158.3 of 158.5 KiB | The player must be a lazy block. Even its registry line may need a rung. |
| Compliance | Counsel's answer (Q1–Q11, 2026-10-06) predates any third-party embed | Not covered. D73's gate stands. |

## Decisions for the author

**VP-1 · Where it lives in files: a ```video fence.** It goes in the activity's `.md`, in the lesson section, above the worked beat.

````
```video
title: Comparing decimals
url: https://youtu.be/abc123
recorded_against: 3fa9c1d2
pause: 3:20
pause: 5:05 | rewind 3:40
pause: 6:30
```
````

- Each `pause:` maps to the next ```faded block after the fence, in order. There are no ids to write and no new items.
- The importer refuses a file whose pause count differs from its faded count, whose times don't ascend, or whose fence sits outside the section holding those faded blocks.
- It also refuses a video in a DoL section or in a quiz or exam. A pause gives a verdict before the check, which those must not.
- **Added by C-176:** it refuses a fence with no pause, and a fence outside a lesson section. D64 forbids the hook, and a zero-pause clip would otherwise pass where there are no faded blocks. The importer has no section kinds, so "lesson" means the heading's title; all 55 catalogue faded blocks sit under `## Lesson {checkpoint}`.
- **Clip length is not checked.** D64 rule 3 now reads "one idea per clip, up to 5 minutes of talking, not counting pauses" (author-confirmed 2026-11-02; their PR #85). Talking time can't be read from a timestamp.
- `rewind` is optional. Without it, "rewind" goes to the previous pause, or the start.
- A new fence means a capability entry, a prompt regeneration and a pin bump on their side.
- *Recommend:* yes. This replaces B-198's step letters; the letter must say so.

**VP-2 · The student's experience: a collapsed card, then the real block on the page.**
- The card reads "Missed this lesson? Watch the catch-up · ⟨title⟩". It stays closed until tapped, so the video doesn't compete with first teaching. Nothing third-party loads until then (VP-6).
- At a pause the video stops and the page scrolls to the faded block, which is the same block every student sees. It gains a "Check" button for this try. After a right answer, the page scrolls back and playback resumes.
- *Why not an overlay on the video:* a phone has no room for it with the keyboard open, and an overlay means a second rendering of blanks, math entry and feedback.
- Native fullscreen is switched off, because the item can't appear inside it.
- *Recommend:* yes.

**VP-3 · The pause check: a new server mode, with no effect on the section's check.**
- `check-activity` gains a `video-pause` mode that grades that one block. It returns right or wrong plus the misconception feedback, and never the answer.
- It doesn't write `section_checks`. The section's own Check stays the real attempt, so first tries (0062), class progress and attempt counts don't move.
- The student's typed answers stay in the block.
- **A wrong answer never traps anyone.** They see the feedback, "Rewind to m:ss" and "Try again". After a second wrong try they also get "Keep going".
- **Feedback is often absent (C-176, counted 2026-11-02):** 26 of the 55 faded blocks bind no `mis.*`, and 11 have no authored feedback. Those show the two buttons only. Files won't be retrofitted for this.
- **Once the section has been checked,** the video plays straight through, with its pause points as markers. Those blocks are already locked.
- *Known limit:* a revising student who has checked the section gets no tries. Filed with a trigger: a teacher asks for revision tries.
- *Recommend:* yes.

**VP-4 · First tries feed the struggling rule, and a new table holds them.**
- `video_pause_tries (student_id, activity_version_id, block_id, skill_id, correct, tries, saved_at)` gets one row per student per block. The first answer's result never changes; later tries only count up.
- `mixed_recent` gains these rows, per class through the class's activities. So "Getting stuck" on the teacher panel and "Keep practising" on the tracker can both fire from a pause.
- This is student-derived data: it needs the data-map and retention-policy entries, and it deletes with the account.
- **No double count (C-176 point 2, checked):** a section check never feeds this rule. `mixed_recent` reads `mixed_attempts` only, so the pause try is the only one of the two that counts, and nothing extra needs building.
- ⚠ **Consequence to accept:** TP-2 kept targeted practice out of this rule so that a student practising what they already got wrong wasn't double-counted. A catch-up student's first tries are real first tries, as C-152(d) asks.
- There is **no watch log**: no record of who played what or how far. It isn't asked for, and it's less student data.
- *Recommend:* yes.

**VP-5 · Staleness: a hash of the beat, computed when the document is saved.**
- `recorded_against` holds a short hash of the worked blocks' text and, for each faded block in order, its blank count and answer keys. Block ids aren't included, because they're re-minted on every save.
- **Revised by C-176.** Hashing faded text would make a typo fix mark the clip stale. Changed numbers or answers still do, because the clip would no longer match the block. A cosmetic edit to the worked beat still does too.
- **Re-stamping** is a person reviewing the clip, pasting the new hash into `recorded_against`, importing and publishing. It needs no new key.
- `tiptapToActivity` computes it and stores `stale` on the block. The importer and the editor both pass through that function, so a teacher editing a Bank copy's faded block marks it stale too.
- **Stale means:** the importer warns (`--strict` fails) and a teacher sees a "Video is out of date" chip. Students don't get the video at all (VP-7); the rest of the activity is unaffected.
- **Getting the hash:** a dry run prints the current value for pasting after recording. A fence with no `recorded_against` counts as stale.
- *Why not hash on the server or in the viewer:* the served copy has its answers stripped, so a changed answer wouldn't show.
- *Recommend:* yes.

**VP-6 · Hosts: YouTube and a plain video file, behind one small player interface.**
- The interface is play, pause, seek, current time, and an event on each tick. Enforcement is a time check every 250 ms; seeking past an unanswered pause snaps back to it.
- **YouTube** uses `youtube-nocookie.com` and its iframe API, with captions forced on and fullscreen off.
- **A file** (any `https` `.mp4` or `.webm`, plus `captions:` with a `.vtt`) uses a native `<video playsinline>`. This is also how the player is tested without a third party, and the school's way out if YouTube is refused.
- The importer refuses any other URL.
- **Nothing is fetched from a host until the student taps play.** The player is a lazy chunk.
- *Recommend:* yes.

**VP-7 · The D73 gate: on the server, and the URL never reaches a student's device (revised by C-176).** My first draft gated in the client and accepted a readable URL. C-176 objected, and it costs little to do properly.
- Sanitize removes `url`, `captions` and `recorded_against` from the served copy for everyone. The title, the pause times and `stale` stay. Removing `recorded_against` matters because it is a hash over answer keys.
- A definer RPC, `video_source(activity, version, block)`, reads the raw version and returns the URL. A teacher who owns the activity always gets it. A student gets it only if they can open the activity, `video_clearance` is on and the clip isn't stale. Otherwise it returns nothing, and any error reads as no.
- The read cache stays one copy per version, because the role check lives in the second read. Students can't go round it: raw versions are owner-only.
- A student who isn't cleared sees nothing, not even a placeholder.
- Turning it on is an author action, and it's guarded: a `verify-` row fails while the setting is on until the checklist below is done and the row is removed on purpose. Another asserts that a student gets no URL with the setting off or the clip stale.
- *Recommend:* yes.

**VP-8 · What must happen before the gate opens.** A TODOS checklist with an owner, not prose (P8):
1. The HoD confirms the school's policy on teacher-recorded, student-facing video.
2. Counsel answers a new question in the packet, under its next free number: a third-party embed on under-13 devices, by host. Q1–Q11 don't reach it, and TODOS already earmarks Q12 for the mixed-practice window.
3. The privacy page and data map name the host.
4. The author's explicit yes.
- A file host would change question 2's answer, so ask about both.
- *Recommend:* yes. I'd draft that question at build time; you take it to the school and counsel.

**VP-9 · Print and offline.** On paper the card prints nothing, because the faded blocks are there anyway. Offline, or if the host fails, the card says "The video isn't available right now" and the activity carries on.
- *Recommend:* yes.

**VP-10 · Editor: it survives a save, and nothing more.** ⚠ **LIFTED 2026-11-12 — see "Amendment 2026-11-12" below.** A read-only card shows the title, URL and pause count, and round-trips. No slash-menu entry and no edit form. A teacher can't add a video in v1. TRIGGER: a teacher asks to attach their own.
- *Recommend:* yes.

**VP-11 · Out of scope, each with a trigger in TODOS.** A teacher's view of who watched (asks for a watch log; needs its own compliance read). Native fullscreen (a tester finds it missing). Tries after the section is checked (VP-3). Self-hosting on the platform (the school refuses every outside host). Teacher-attached videos (VP-10).
- *Recommend:* yes.

**VP-12 · Build slices.** Each lands on its own.
1. **Fence and schema:** the block, importer refusals, hash and `stale`, sanitize removing the URL, capability entry, prompt, both Edge Function bundles. Author: redeploy `get-activity` and `check-activity`.
2. **Player and gate:** the card, both hosts, `video_clearance`, `video_source`, teacher-only. Author: one migration. Testable with a file host and teacher accounts.
3. **Pause checks and first tries:** the `video-pause` mode, `video_pause_tries`, `mixed_recent`. Author: migration, then `check-activity` redeploy.
- The pilot is one file once slice 3 is live and a clip exists. Students still wait for VP-8.
- *Recommend:* yes.

**VP-13 · The curriculum side's answers (B-229 → C-176, 2026-11-02).**
- Fence: yes, with the two refusals now in VP-1. Their lint learns it, with the capability entry, prompt and pin bump, once the author has ruled.
- 801's one-faded files: a one-pause clip is accepted with no special case, but 801 stays out of the pilot because its faded blocks have no mistake feedback.
- Hash: revised as in VP-5. Gate: revised as in VP-7.
- Pilot: 701/01. All three faded blocks have mistake feedback (checked in the file), fading from 1 blank to 4.
- No objection to the rest.
- B-230 carries the rulings, including that `recorded_against` is all a re-stamp needs and that no double count exists.

## Amendment 2026-11-12: teachers insert and edit clips (lifts VP-10)

**Why:** the author's rule of 2026-11-12, "every feature ships with a GUI" (CLAUDE.md). It reached this feature first. Ruled "yes to all" by the author on the day.

- **V-1:** a "Video" entry in the slash and Insert menus, under Media & figures. VP-10 and VP-11's "teacher-attached videos" are lifted.
- **V-2:** the form sits on the card: title, link (YouTube or an https .mp4/.webm), captions (a file only, required there), and pauses (m:ss, optional rewind) with add and remove. It checks with the fence parser's own rules (`videoProblems` in `videoFence.ts`, now shared), and writes the node only when the whole draft is a valid clip. A stored clip is always one the importer would accept.
- **V-3:** the card says live why a clip won't reach students (`lib/videoPlacement.ts`): quiz, exam, locked, DoL, a second clip, or more pauses than faded examples after it (the Lesson-title and equal-count reasons were dropped 2026-11-21, below). It re-checks the whole document 300 ms after an edit, and when the activity's type or submission mode changes.
- **V-4:** "This video matches the lesson as it is now" sets `recorded_against` to the current beat hash. It is the teacher's own statement that the clip still matches, and it replaces the dry-run paste step for anyone without the importer.
- **V-5:** insert anywhere, like every block; the card's reasons steer. Removal is the normal block controls.
- **V-6:** a teacher's markdown paste still drops the fence (TODOS, with a trigger).
- **V-7:** the VP-8 checklist gains an item: clearance must cover teacher-attached clips and any file host, or apply to catalogue clips only.

**As built (2026-11-12).** App-only: no migration, no Edge Function bundle, no `capability-facts.json` change, no letter. Live on push.
- `Video.ts` gained a lazy NodeView (`VideoView` → `VideoViewBody` + `VideoForm`, the ChartView pattern), an `insertVideo` command and `storage.meta` (the activity's type and submission mode, written by `Editor.tsx`'s `videoMeta` prop).
- **A new card has `data: null`,** which serialize drops (`videoAttrsComplete`, shared with serialize). The card says "Not saved yet" until it has a title, a link and a pause.
- **`clipIsPlaced` is unchanged** (it is in the grading bundle). `videoPlacement.test.ts` holds `clipReasons` to it case by case: no reasons ⇔ placed.
- **Found while building:** the old "no slash item" test imported `SLASH_MENU_ITEMS`, a name the module never exported, so it passed whatever the menu held (P9). Replaced with a test that the entry exists and inserts a card a save drops.
- **Students are unaffected:** `video_clearance` is off, and `video_source` already gives an owning teacher the URL for a preview.
- **Fable review (no P0; P1 = an unused import, fixed). Its P2s, all fixed:**
  - A new link drops the confirmation, because the beat hash doesn't cover the URL.
  - A pasted card the fence would refuse arrives empty.
  - A throw in the card's recheck shows no status, never a stale "Ready".
  - The card's clip counting is one function (`keptClipsBefore`), tested over incomplete cards, columns and sections.
  - The equivalence test asserts its baseline.
  - Each fix was mutation-tested.

## Amendment 2026-11-21: the save rule relaxes for teachers' own clips

**Why:** the author, 2026-11-21, after placing a clip in the stress-test activity. The "Lesson" title rule made teachers name a section a particular way, and the equal-count rule refused a clip that covers only the first faded example. Ruled "yes, relax both".

- **R-1 · Any section title.** `clipIsPlaced` no longer reads the section's title. D64's "never first teaching, never the hook" stays a catalogue rule.
- **R-2 · Fewer pauses than faded blocks.** Pauses map to the first N faded blocks after the clip. Any after those are ordinary questions: no stop, no pause verdict (the server's `index < pauses.length` already held this). More pauses than faded blocks is still refused, because a pause with nothing to stop at has nothing to ask.
- **R-3 · The beat hash covers only the paused blocks** (`slice(0, pauses.length)`). Editing an unpaused faded block doesn't make the clip stale. When the counts are equal (every catalogue clip, and every clip placed before today) the hash is unchanged, so no stored `recorded_against` moves.
- **R-4 · The importer stays strict** (`videoImport.ts`: a `## Lesson` heading and equal counts). That is C-176's contract with the curriculum side, so no letter, prompt, capability or pin change.
- **Cost:** `clipIsPlaced` is in the grading bundle, so `check-activity` is redeployed. Until then the live server refuses the relaxed placements as before (fail closed).

## Amendment 2026-11-21 (b): open or collapsed

**Why:** the author, the same day. A teacher's own clip is often the main teaching, so hiding it behind "Missed this lesson?" is the wrong default for them. Ruled "yes to all five".

- **D-1 · `display: 'open' | 'collapsed'` on the block**, set in the video's form ("How students see it"). Absent means collapsed.
- **D-2 · A new editor card defaults to open.** A stored clip without the field (every catalogue clip, and teacher clips saved before today) stays collapsed. The ```video fence has no key for it, and `display:` is refused as an unreadable line, so the catalogue contract (C-176) and the prompt are unchanged. `capability-facts.json` did not move, so no pin bump.
- **D-3 · Open is a full-width 16:9 frame with the title and a play button.** The player, and so the host, loads only on the press (VP-6 holds). No YouTube thumbnail, because that image is itself a request to Google.
- **D-4 · Open drops the catch-up wording** and shows the title. Collapsed keeps it.
- **D-5 · Pauses, "Keep going", the gate and print are unchanged.** Offline at the press shows "isn't available" and keeps the play button.
- **Cost:** a schema field, so both server bundles move. `SANITIZER_ALGO_REV` 6 → 7 (Fable review): the serve path's parse drops an unknown field, so a row cached by the old function would keep serving collapsed; the bump orphans it. Deploy `get-activity` before the push anyway, and `check-activity` for bundle parity.
- **Fable review fixes:** `display` is written only when open or already set, so an untouched stored clip reads back identical; a radio choice on an empty new card shows no problems; a served-path test (`sanitize.test.ts`) binds the field to the served copy and was mutation-tested.

## As built

**Slice 3 (2026-11-03): pause checks and first tries.** Migration 0079, `check-activity` redeploy.
- **The mode:** `video-pause` in `server/video-pause-handler.ts`. It grades one block in isolation and returns right or wrong, with mistake feedback and no answers, per-blank verdicts or solutions.
- **It asks D73's gate first (not spelled out in VP-3).** The handler calls `video_source` as the caller before it grades. Without that, any signed-in student could get a verdict on a clip's faded blocks before the section's check, with clearance off.
- **The block must be a placed clip's pause:** the same rule as a save (`clipIsPlaced`), so no DoL, quiz, exam or locked file gets a verdict even if a stored `stale` says otherwise.
- **Recorded before the verdict leaves,** so a failed write returns no verdict. A teacher's own tries record nothing.
- **Nothing typed is no try (a call VP-3 left open).** It records nothing and says "Type your answer first", and it counts as a miss, so a student who can't answer can still reach "Keep going". A blank left empty in an answered block counts as wrong.
- **A failed check offers "Keep going" at once,** because the network isn't the student's mistake.
- **Try ceiling (not in VP-4):** 30 per block, since every retry is a free verdict. Over it returns 429 and no verdict, which the screen reads as a failed check.
- **A section check landing during a stop** closes the stop. After it the server records nothing and the clip carries on.
- **What VP-4 reaches:** `mixed_class_students` ("Getting stuck") and the tracker fire from a pause alone (`verify-0079` B5b). "Who to see first" doesn't, because its group 1 also requires mixed practice today on a skill served today, by its own rule. `mixed_class_summary`'s first-try counts now include pauses, and a skill with no bank can appear in it.
- **Seam:** `setVideoLink` replaced `setVideoSourceRpc`, handing over the client and the check URL. It is a plain `fetch` in the clip's chunk, because `functions.invoke` with a region adds an `x-region` header the function's CORS allow-list refuses. The Fable review caught that; stubbed routes have no preflight, so `video-clip.e2e.ts` now reads the real allow-list.
- **Known, accepted:**
  - A republish mints new block ids, so a student's try on the new version is a second "first try" on the skill.
  - `mixed_class_summary`'s practising count now includes a student who only answered a pause.
  - The section's Check landing during a stop leaves the clip paused where it is, because the student is reading their result.
- **Retention (author ruling 2026-11-03, reading confirmed the same day: not the school year plus 30):** a first try goes 30 days after the first answer, by `prune_video_pause_tries` (0080), built and not armed. Arming is on the VP-8 checklist, before clearance. So a pause stops counting toward "Getting stuck" and "Keep practising" after 30 days, and a mixed-practice try doesn't.
- **Not proven yet:** a real try on live needs an owner's clip, which records nothing, so a student's row is proven only by `verify-0079`. YouTube is still unproven until the first real clip.

**Slice 2 (2026-11-02): player and gate.** Migration 0078. Teachers who own the activity only, because `video_clearance` is off.
- **Gate:** `video_source` as VP-7. Reached through `setVideoSourceRpc`, a one-call seam set when the app boots. Print never calls it. A preview on any other surface does, and the gate returns nothing unless the caller owns a real published clip.
- **Locked activities are refused (from the Fable review, not in VP-1; author confirmed 2026-11-03, "for now"):** by the importer and on save. A locked section's check can't be redone, so a pause must not give a verdict before it, and its frozen fieldset would disable the card's buttons. No catalogue file is locked today.
- **Shell:** exactly at the 158.5 cap after moving the read into the clip's chunk, with zero headroom. Slice 3 must add nothing eager.
- **Interim at a pause:** the clip stops, the page scrolls to the faded block, and a "Keep going" button sits in that block through a portal. Slice 3 replaced this with the check.
- **The faded blocks are found in the rendered section,** because the shell has no room for another context field. The order matches `videoPauseTargets`.
- **Opening the card starts the player,** so "Watch" is the one tap VP-6 asks for. The tap is also the gesture a browser needs for sound.
- **VP-9 gap, accepted:** a failed read of `video_source` shows nothing, not "isn't available", because the client can't tell a failed read from a refusal and a student who isn't cleared must see nothing. The message shows when the student is offline at the tap, or the host fails after a URL arrived.
- **For counsel:** the YouTube iframe API script loads from `www.youtube.com`, even though the player itself is on `youtube-nocookie.com`. It loads only after the tap. The new packet question must say so.
- **Review fixes (Fable):** the hide rule now names the viewer's wrapper, because the bare attribute hid the editor's card, which slice 1 had shipped. The stop sits in the block's content column. A hung YouTube script ends in "isn't available" after 15 seconds. The card can close, and reopening retries.
- **Not proven yet:** the YouTube host has only a unit test with a fake player. The file host is proven in a real browser with a real recorded clip. The author's first real clip is the YouTube proof.

**Slice 1 (2026-11-02): fence and schema.** No migration.
- `VideoBlock`, `video-beat.ts` (hash, staleness, host check), `videoFence.ts` (grammar), `videoImport.ts` (placement).
- **Catalogue only, enforced:** `ImportOptions.catalogue` is set by the batch importer alone, so a teacher's paste drops the fence with a warning (VP-10). The fence is taught in the catalogue prompt and not the teacher's.
- **Added to VP-1's refusals:** one clip per section, and none inside another block, a reference panel, a teacher guide or a practice bank.
- **VP-6 detail:** a video file must have `captions:` (D64's "captions on"), and `captions:` is refused on YouTube.
- **Until slice 2** the viewer's `Video` renders an empty hidden element, and a stylesheet rule hides the frame, so an early import leaves no gap or placeholder. `title`, `pauses` and `stale` have no viewer consumer until then: `stale` and the title are read by the editor card and the importer, and the pause times by nothing yet. Slice 2 owes that wiring.
- **Save-time placement (from the Fable review):** the editor can copy, paste or drag a card past the importer's rules, and a Bank copy has no file fingerprint to stop it. So `stampVideoStaleness` applies the same rules on every save and fails closed: a clip in the wrong place is stale whatever its hash. Pasting a card is still possible, so VP-10's "can't add" holds for students, not for the editor surface.
- **Shell budget:** 158.4 of 158.5 KiB after this slice. The player is lazy, and slice 2 can't add an eager byte without a rung or a cap ruling.
- **Stale in the editor** shows what the last save computed, so an edit appears on the card after the next open.
- **Proof:** a strict dry run of the real pipeline, on a copy of the catalogue with a clip added to 701/01, failed unstamped and passed once the printed hash was pasted. Guards mutation-tested six ways (each strip, the stamp call, answer keys in the hash, the catalogue gate, the card's chip).

