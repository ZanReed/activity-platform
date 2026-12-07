# Counsel / district review packet — gate D24

> **Prepared for the author to hand to counsel. NOT legal advice, and not a
> substitute for the read it asks for.** Assembled 2026-08-15 against shipped
> reality (live migrations, live Edge Functions, live row counts), not against
> the project's own status notes.

> **COUNSEL'S ANSWER — as reported by the author, 2026-10-06.** The author
> told the build session that counsel had replied: the **current measures are
> sufficient** and the project may move forward. Asked which questions that
> covered, the author answered **the whole packet, Q1 to Q11**. What this
> file holds is that report, in the author's words; **no written opinion from
> counsel is in this repository**, and nothing here records counsel's
> reasoning question by question. The files in the pack keep their DRAFT
> marking until the author says otherwise. What the answer changed on the
> platform side is recorded in STATE.md and TODOS.md (the two arming
> checklists each had a counsel step; both are marked answered there, and
> neither removal mechanism is armed by this). **Asked directly the same day
> whether that answer covers students under 13, the author said yes: counsel
> cleared under-13 use.** The product and the pack still state a 13+ floor;
> changing that wording is a separate, author-ruled change, not done here.
>
> ⚠ **Update (drift audit 2026-10-07): that change has since been made.** The
> author ruled U-1 to U-4 the same day and it is BUILT and live (migration
> 0053): a teacher confirms either "every student is 13 or older" or "this
> class includes students under 13, and my school has authorized their use";
> `POLICY_VERSION` is `2026-10-06-draft-4`, and the privacy policy and the
> school-authorization template carry the new wording. The sentence above is
> left as it was written.

This packet exists because the compliance pack has never had legal review and
every file in it is marked DRAFT. It does two things: says exactly what changed
since the last time the pack was stable, and asks the specific questions whose
answers change what gets built next.

---

## 1. What is being reviewed

| File | What it is |
|---|---|
| `privacy-policy.md` | The student/parent-facing notice. Carries the in-product `POLICY_VERSION`, `2026-08-15-draft-3` when this packet was assembled (now `2026-10-06-draft-4`, the under-13 wording) |
| `data-map.md` | Every personal-data column, its source, purpose, and retention |
| `retention-policy.md` | The windows, what enforces them, and what is still intent rather than behavior |
| `school-authorization-template.md` | What a school signs / a teacher confirms |
| `README.md` | The pack's own framing |

The in-product string a teacher's attestation is recorded against is
`POLICY_VERSION` in `packages/app/src/lib/policyVersion.ts`. It is stamped onto
every class's 13+ assertion and every self-serve teacher's educator confirmation,
so it is the version that has legal meaning in the data, whatever the individual
documents' own headers say (see Q8).

## 2. Posture in one paragraph

Single operator, no ads, no data sales, no third-party analytics. Students sign
in with Google only; the platform holds school email, an optional display name,
class membership, and schoolwork (answers, scores, attempt counts, timestamps),
including free-text answers that cannot be data-minimized. Consent rides the
school relationship: a teacher enrolls a class and confirms both that every
student is 13 or older and that their school authorizes the use. Retention is
enforced by a live nightly job, not by intent. The anonymous submission path,
its IP hashes, and all of its rows were deleted outright in August 2026.

## 3. What changed since the last stable version (`draft-2`, 2026-08-07)

One architectural change drives all of it: **self-serve admission** (migration
0033, live 2026-08-15). Before it, an account could exist only if the operator
had pre-authorized the email or the district domain. Now anyone with a Google
account can sign in.

**3.1 A person can now hold an account before any teacher has vouched for them.**
Unknown Google sign-ins are admitted into a contained `pending` role that holds
no access — it cannot open a class, join one, submit work, or see any roster.
Such an account stores an email address and the Google identity link, nothing
else. It becomes a student only by entering a teacher's class code.
*(`privacy-policy.md` → "How you get an account"; `retention-policy.md` →
"Accounts that never joined a class".)*

**3.2 Teachers can now set themselves up by attestation.** A self-serve teacher
confirms they are an educator authorized by their school, and that confirmation
is recorded with the date and the policy version they saw
(`users.educator_attested_at` / `_version`). There is no verification of the
claim beyond the confirmation itself. Self-serve teachers are structurally
capped at 5 classes and 50 members per class; operator-added teachers are exempt
via `users.teacher_caps_exempt`. *(`data-map.md` table; Q2 below.)*

**3.3 A disclosure the operator chose to state plainly rather than bury.** A
signed-in account with no class can open an activity if a teacher shares its
link directly — activity content is readable by any signed-in user holding the
link, carried over from when activities were published as public web pages.
Student work is not: answers, scores, rosters and membership remain visible only
to the student who wrote them and their teacher.
*(`privacy-policy.md` → "One thing worth being plain about"; Q3 below.)*

**3.4 Two retention items closed by data removal, not by mechanism.** The
`ip_hash` / `user_agent` abuse fields had a stated 30-day window with no scrub
job ever built. The path that wrote them was demolished in August 2026: all rows
wiped, the write path dropped, nothing can create new ones. The window is now
moot rather than enforced. *(`retention-policy.md` table.)*

**3.5 Never-joined accounts fall under the existing dormancy window.** 400 days,
derived from account activity rather than a stored flag, purged by the same
nightly job. No separate mechanism.

## 4. The current live position, stated plainly

The author should not let this be discovered mid-conversation:

- **Teacher self-serve is OPEN right now.** The original plan gated it on this
  counsel read. Migration 0033 shipped both promotion paths together and the UI
  ships both doors, so applying the migration opened teacher self-serve at the
  same moment as student admission. **The author reviewed and accepted this**
  (the site is unadvertised, the caps bound any single bad actor, and the read
  was intended soon regardless). It is an accepted risk, not an oversight — but
  it means the read now covers live behavior rather than a pending change.
- **Live data as of 2026-08-15:** 3 teacher accounts (all operator-added), **0
  students**, 1 class, 0 class memberships, no district domain seeded. No real
  student data exists yet. This is the cheapest possible moment to change any
  answer below.
  *Update (drift audit 2026-11-30): this snapshot is dated and no longer
  current. Live now holds 1 student account (the author's own test account),
  2 classes, 1 class membership, and still no district domain. Read live
  counts with `execute_sql`, not from this paragraph.*
- **Nothing is advertised.** No marketing, no listing, no external users.

## 5. Questions for counsel

Each names the platform's current position, so counsel can confirm or correct
rather than start from scratch.

**Q1 — Is teacher-anchored enrollment as implemented an adequate school-consent
mechanism?** Current position: a teacher enrolling a class, confirming 13+ and
confirming school authorization, is what permits collection from students, on the
school's behalf, for education only. Modeled on the "enrollment through our
Classes system = the school provides consent" wording used by comparable
platforms. The operator deliberately carries its own duties (direct notice, data
minimization, education-only use) rather than assigning them to the school — the
distinction the FTC drew in its 2023 Edmodo action, where the violation was
outsourcing COPPA responsibilities to schools while also using the data for
advertising. **Does the implementation carry that weight?**

**Q2 — Does an unverified educator attestation carry the authorization it
asserts?** Today anyone with a Google account can confirm "I am an educator
authorized by my school" and immediately create classes and read the email
addresses of students who join. There is no school-email check, no domain
requirement, no manual approval. The mitigations are the caps (5 classes / 50
members), a full audit trail, and the fact that a fraudulent teacher must
persuade real students to enter their class code. **Is attestation alone
defensible, and if not, what is the minimum bar — school-email heuristics,
manual approval before the first class, or something else?**

**Q3 — Is the link-shared-content disclosure handled correctly?** Any signed-in
account, including a role-less one, can open teacher-authored activity content
via a direct link. This is teacher-authored material, not student data, and the
policy states it plainly. **Is stating it sufficient, or does it need consent
treatment, a permissions change, or different placement?**

**Q4 — Is the per-class 13+ assertion a defensible basis for excluding
under-13s?** The platform declines under-13 use entirely in this version. The
only mechanism is the teacher's per-class confirmation — students are never
asked their age and no birthdate gate exists. **Is teacher assertion an adequate
basis, or is a student-facing age gate required?** If the answer is that
under-13 support needs the full school-consent mechanism, that is a separate
build we have deliberately not started.

**Q5 — On what basis is a pending account's data held?** Before any teacher has
vouched for them, the platform holds a person's email address and Google
identity link. If that person is a student, the school-consent chain has not yet
attached. **Is holding it under the same basis correct, does it need its own
notice, or should un-redeemed accounts be purged on a much shorter clock than
400 days?**

**Q6 — Are the retention windows acceptable?** Student work 400 days from the
end of the last class membership; accounts 400 days of dormancy; explicit
deletions 30 days; audit log 2 years, with the actor's identity nulled on purge
so the security event survives without naming a person. One known gap, disclosed
in place: **nothing purges class rows today**, so a class row and its assertion
record are retained indefinitely (conservative for a compliance record, but an
intent rather than a behavior). **Are these defensible, and is the class-row gap
acceptable to leave as-is?**

**Q7 — Which state regimes attach, and what paperwork is needed before the first
real classroom?** Illinois SOPPA, NY Ed Law 2-d and their siblings require
signed per-district agreements for school-directed services. No DPA template
exists yet; the plan is to draft one with counsel when the first district asks.
**Is that sequencing right, or should a signable template exist before the first
outside teacher?**

**Q8 — How should the pack be versioned and dated?** Three inconsistencies to
resolve: the privacy policy carries `POLICY_VERSION 2026-08-15-draft-3`, while
`data-map.md` and `retention-policy.md` carry their own independent draft
numbers with older dates; the effective date is an unfilled placeholder
(`⟨date⟩`); and the operator's legal name and contact email are placeholders
(`⟨legal name / contact email⟩`). The in-product string stamped onto every
attestation is `POLICY_VERSION`. **Should the documents share one version
string, and what must be filled before anything is shown to a real school?**

**Q9 — Is the attestation wording itself right?** Current text: *"I am an
educator, and I am authorized by my school to use this platform with my
students."* Recorded with date and policy version, unchecked by default, and
required before the account is promoted.

**Q10 — Do de-identified daily aggregates that outlive a purged student's work
count as retained student data?** (Added 2026-08-16; nothing is built yet — the
answer shapes a planned feature.) The platform plans daily per-question
aggregate rows (counts only, no names or ids) that would survive the deletion
of the student work they summarize, and would NOT be recomputed when a student
account is purged — a distinct-student count cannot be decremented without the
identifiers the tables deliberately refuse to hold. They ARE deleted with the
activity they describe. The edge case: in a class of one, a surviving row
still says *one student got this question wrong on this day*, and the teacher
can tell who from memory and the roster. **Is that retained student data under
the promises in retention-policy.md — and if so, is the right mitigation
suppressing aggregates below a minimum cohort size, coarsening the time grain,
or disclosure alone?** The current position (held, not shipped): the only
reader is the teacher who could already see the live data, and the roster
relationship carries the consent — but that reasoning is only obviously true
while the underlying work still exists.

**Q11 — Timed practice data: is recording how fast a student answers, and a
typing-speed baseline, covered by the same authorization as their answers?**
(Added 2026-10-05. The tables exist in migration 0045; **the author's ruling
is that this question reaches counsel before that migration is applied to the
live database**, and nothing has been collected.) A teacher can open a short
number-facts check for a class. For each fact the platform stores what the
student typed, whether it was right, whether they skipped it, and the response
time in milliseconds; and per student, a typing-speed baseline (milliseconds
per keystroke) from a copy-typing warm-up. It is not a grade. Only the class's
teacher sees per-student results; a student sees their own count and nothing
about the class. Three things we ask:
(a) **Is response-time data a different category** from the answers already
covered — closer to a behavioural or processing-speed measure — and does the
teacher attestation (Q2) and the per-class 13+ assertion (Q4) cover it without
a separate notice to families?
(b) **Retention.** *(Updated 2026-10-06: the mechanism now exists but is
switched off — migration 0048. "The school year" is an end date the teacher
gives per class; the data becomes removable 30 days after it, at most 400 days
after the check, and 30 days after a class is deleted. Nothing runs it until
this question is answered.)* The stated window is the school year the data was made in,
but the prune that would enforce it is not armed; until it is, the data lasts
until the account is purged (30 days after an on-request deletion, 400 days of
dormancy). Is stating the window with that caveat acceptable for a first
class, or must the prune be switched on first?
(c) **A public demo page** (`/facts/demo`) runs the same exercise with no
sign-in and stores and transmits nothing (verified by an automated test that
the page makes no request to the backend). It is reachable by anyone,
including a child under 13. **Does a page that collects nothing raise any
under-13 obligation simply by being usable by a child?**
For an under-13 class the answer to (a) gates everything; for a 13+ class the
author's position is that it gates nothing new (design ruling A2).
*(Added 2026-10-06, after Q11 was sent: a DAILY practice built on the same
exercise now exists in the database design — migration 0050, not yet live.
It records the same data as the check, but in a short session each school
day while the teacher has it switched on, and it derives each student's
progress from those records without storing it. It follows the same
retention window. Questions (a) and (b) apply to it unchanged; the only new
fact for counsel is the FREQUENCY. Please read (a) and (b) as covering both.
The author also placed the first classes as Years 7–10, so Q4 and D7's
under-13 questions are no longer hypothetical.)*

**Q13 — DRAFT, not yet sent. Third-party video on students' devices (curriculum
D64 and D73).** The platform has a catch-up video player that no student can
reach yet. A server setting keeps it off, and a student's device doesn't receive
the video's address while it is off. Before turning it on, the author needs an
answer to this: **may a student, some of them under 13, watch a teacher-recorded
clip embedded from a third-party host?**

What would happen on a student's device, only after the student opens the clip's
card, and nothing before that:
- **YouTube, unlisted.** The player comes from `www.youtube-nocookie.com`, and its
  control script loads from `www.youtube.com`. Both are Google hosts and receive
  the device's IP address and browser details. The clips hold no student data.
- **A plain video file on a host the school chooses.** That host receives the same
  device details, and no Google service is involved.

The platform keeps no watch log. It would record a student's first answer at each
pause against the skill, like any other first try, so that row does show the student
reached that pause.

Please say which host, if either, is acceptable, what the school authorization and
privacy page must say first, and whether the answer differs for students under 13.
*(Numbered Q13 because TODOS earmarks Q12 for the mixed-practice window. Renumber
if that one isn't sent first.)*

**Q14 — DRAFT, not yet sent. Photos of students' handwritten working
(media-submissions.md, ruled 2026-11-18; migrations 0093–0098).** The platform will
let a student photograph their working on paper and attach it to a question, so
the teacher can grade it. The storage is built and no student can use it yet: a
server setting keeps it off, and it stays off until this question is answered.
**It will open first as a pilot for the operator's own local teachers only**:
a teacher must be marked as a pilot by the operator before their students can
add a photo at all, and every other school's teachers do not see the feature
(ruled 2026-11-19).

**Who the platform is to the school** (this decides most of what follows). A
teacher signs up, confirms they are an educator authorised by their school
(3.2, Q2), and enrols their own class; that enrolment, on the school's behalf and
for education only, is what permits collection from students (Q1). **No school
or district has a contract with the platform today.** The platform is operated
by its author **personally, as an individual based in New Zealand**; there is
no company or other legal entity behind it. Users today are in New Zealand and the United States.
**Which US states is not yet known**, so please answer for the general case
and name any state law (for example California's SOPIPA or New York's
Education Law 2-d) that would change the answer if users are there.

What the platform does with a photo:
- **Where it is held.** The photo is stored with Supabase, the platform's
  database and storage provider, which runs on Amazon Web Services in the
  **us-east-2 region (Ohio, USA)**. Supabase and AWS store and process it only
  for the platform. The operator can technically read the store (with the
  project's service key); no other teacher, school or outside company
  receives it, and nothing about it is public.
- **Who can see it in the app.** Only the student and, once the student hands
  it in, the teacher who owns the activity.
- **Metadata.** The platform's app shrinks and re-saves every photo on the
  student's device before upload, which removes the metadata a phone attaches,
  including GPS location. On the phone path below, the server also removes it.
  On the main path the server does not yet: someone bypassing the app could
  store a photo with its metadata, though only in their own question's slot.
- **How long it is kept.** It is deleted **30 days after the student's grade
  on it is released**. If the grade is never released, it is deleted at the end
  of the school year plus 30 days (never later than 400 days); a photo that is
  never handed in goes after 7 days. The grade and written feedback stay.
  On the Supabase Pro plan (moving there before February), daily database
  backups keep the photo's RECORD (who, which question, when; not the image)
  for up to 7 days after deletion. Storage files are not part of those backups,
  so the image itself is gone when the sweep removes it.
- **On the device.** A copy may wait on the student's device while it is
  offline, until it uploads or the student signs out (sign-out deletes it).
- **From a phone.** A student may also send a photo from a phone by scanning a
  code on their screen. The phone doesn't sign in; the code lets someone
  upload into that one question for 10 minutes and can read nothing.
- **Notice.** At the point of capture the student sees: "Photograph only your
  working. Keep faces and names out of the picture."

Please answer:
- **(a)** A photo may incidentally show a face, hands, a home or another
  student's name. Is the posture above sufficient for this new kind of data?
  Is the one-line notice at capture enough, or must families be told more
  directly, and where?
- **(b)** Does the answer differ for classes that include students under 13
  (COPPA treats a photo showing a child as personal information), or for any
  US state's student-privacy law that applies whatever the student's age?
- **(c)** Teachers' views of a photo are not logged, the same as for typed
  answers today. Is that acceptable? Separately: should OPERATOR access (the
  service key, any support access) be logged, and is that what a school would
  expect to ask about?
- **(d) Reading a photo's text with AI to help the teacher grade (not built;
  drafted 2026-11-19).** Today no photo, and nothing taken from one, goes to
  any AI service. We would like a later version to turn the handwriting in a
  photo into text (optical character recognition, "OCR") and give that text
  to an AI model that SUGGESTS a grade against the teacher's rubric. What
  would stay the same in every version below:
  - The teacher grades. The model's suggestion is shown only to the teacher,
    who accepts, changes or ignores it. Nothing reaches the student until the
    teacher releases a grade, as today.
  - The model is given the question, the teacher's rubric and the text read
    from the photo. It is not given the student's name, email, class or
    school. The photo itself may still show a name the student wrote on the
    page, so the text can contain one.
  - The text read from a photo is deleted on the photo's own clock (30 days
    after the grade is released, at the latest the end of the school year
    plus 30 days). It is never used to train a model.

  There are four ways to wire it, from most to least contained:
  1. **Both steps on the platform owner's own computer.** The OCR and the
     model both run on hardware the platform owner controls (planned: a local
     machine, the same one planned for grading typed answers). No photo or
     text leaves it.
  2. **OCR by an outside service, the model on our own computer.** The PHOTO
     goes to an OCR company (for example Mathpix, which specialises in
     handwritten maths); the text comes back and goes no further.
  3. **OCR on our own computer, the model at an outside AI company.** Only the
     TEXT leaves, never the photo.
  4. **A hosted AI model reads the photo directly.** The PHOTO goes to an
     outside AI company.

  Please answer:
  - **(d1)** Option 1 adds no new third party (the storage providers named
    above still hold the photo, as they do today). Does it need anything
    beyond the posture in (a)? The photo would move from cloud storage to a
    physical machine: we would give it disk encryption, physical security and
    the same deletion clock.
  - **(d2)** For options 2–4: is sending the photo, or the text read from it,
    to an outside company a disclosure of student records that needs its own
    basis (a school's authorisation or contract, a data processing agreement
    with the provider, notice to families, or consent)? Is the TEXT treated
    differently from the photo, given it can still contain a name and is the
    student's own work?
  - **(d3)** What would we need from such a provider, at minimum? For example:
    a written agreement, no retention after the request (or a stated short
    window), no use for training, and a stated country of processing. Students
    and teachers are in New Zealand and the United States: does where the
    provider processes the data change the answer?
  - **(d4)** Does any answer differ for classes that include students under
    13?
  - **(d5)** We would blur a name the student wrote on the page on OUR side,
    before anything is sent (we cannot promise to catch every one, and the
    work itself can still identify the student). Would that change any answer
    above, or is it data minimisation only?
  - **(d6)** Do teachers, students or families need to be told that AI helps
    with grading, even in option 1? If so, where (the teacher's terms, the
    privacy page, the class join screen)?
- **(e)** No automated content scanning is planned, and only the owning teacher
  sees a photo. We assume no law requires scanning. The open part is what
  happens when a teacher sees something that suggests abuse, or a student
  uploads explicit imagery: today the photo would be deleted on schedule. Do we
  need (i) a "flag to the platform" action for the teacher, (ii) a hold that
  stops the deletion clock for a flagged photo, (iii) a written operator
  procedure for reporting (NCMEC in the US, the Department of Internal Affairs
  in New Zealand), and (iv) guidance that teachers follow their school's
  child-protection policy rather than download or forward anything?
- **(f)** Is the phone upload with no sign-in (bound to a 10-minute code tied to
  one student and one question) acceptable, including for students under 13?
  As built (migration 0095): the code is 256 random bits, kept only as a hash,
  carried in the part of the link a browser never sends to a server, and it can
  send at most the question's remaining 1–3 photos and read nothing. The phone
  is shown the activity's title and the question, never the student's name.
  The server removes all photo metadata (including GPS location) before
  storing. It is refused in a quiz or an exam, and the student sees every photo
  that arrives and can remove it. Known residue: the phone may be a parent's,
  and its camera roll keeps the photo outside our control; a QR-scanner app
  may log the full link (the 10-minute expiry limits that).
- **(g) Moderation (New Zealand, NCEA).** If a photo is evidence for an
  internally assessed standard, schools must keep assessment material
  available for external moderation, often until the end of the year. Deleting
  30 days after the grade is released could remove the only copy. Is it enough
  to give the teacher a "keep for moderation" or "export" action (which would
  extend the clock to the end of the school year, or hand the teacher a copy
  they then hold under the school's policy), or does the platform need to
  change its default?

**Q15 — DRAFT, not yet sent. A teacher downloads a class gradebook
(docs/design/gradebook-export.md, ruled 2026-11-20; migration 0102).** On the
class progress page a teacher can download one spreadsheet of their class: each
student's name and school email, how much of each activity they have done, the
computer-marked percent, the hand-marked points the student has already been
shown, mastery-check passes, and (only where the teacher switched practice
scores on) practice scores. A simpler version without emails or hand marks has
been downloadable since 2026-11-13. The file is built in the teacher's own
browser and saved to their own computer; the platform keeps no copy and does
not log the download.
- (a) From the moment it is saved, the copy is outside the platform's
  retention and deletion: removing a student's account later does not reach
  it. The privacy page and retention policy say the copy is "kept under the
  school's own records policy". Is that enough, or should the school
  authorization template say so in terms?
- (b) Should each download be recorded (who, which class, when) in the audit
  log, as grade writes and releases are?
- (c) Including the school email is the author's ruling (it is the most
  reliable way to match the file to a school gradebook). Is an email in a file
  a teacher holds acceptable for under-13 classes enrolled by school
  authorization?

**Q16 — DRAFT, not yet sent. The breach response plan
([breach-response-plan.md](breach-response-plan.md), drafted 2026-12-07).** A
one-page plan for a one-person operator: contain at once, assess within 24
hours, tell affected schools within 48 hours (the signed agreement promises
72), and notify the Privacy Commissioner within 72 hours when a breach is
likely to cause serious harm. Its four open questions are listed at its end:
(a) whether those deadlines are right, (b) which rules apply to US schools,
(c) whether having no backup person is acceptable for a pilot, and (d) who
tells families.

## 6. What this packet deliberately does not do

- It does not ask counsel to review code, and no answer above depends on
  reading any.
- It does not cover the guest tier (join code + nickname, nothing identified
  persisted), which is designed but not built.
- It does not cover additional sign-in providers, under-13 support, or district
  SSO integrations, all of which are deferred.
- It states no position on whether the currently-open teacher self-serve should
  be closed pending the answers. That is the author's call, informed by Q2.
