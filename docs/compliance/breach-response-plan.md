# Breach Response Plan

> **DRAFT FOR COUNSEL REVIEW — NOT LEGAL ADVICE.**
> Version `2026-12-07-draft-1`. Written for a one-person operator. Placeholders are marked `⟨…⟩`. The open questions for counsel are at the end and in [counsel-review-packet.md](counsel-review-packet.md) → Q16.

## What counts as an incident

**Any time student or teacher personal data may have been seen, changed, lost or deleted by someone who should not have, whether or not it was deliberate.** Examples for this platform:

- someone gets into an admin account: Supabase, GitHub, Cloudflare, or the operator's email
- the Supabase secret (service-role) key or a database password is exposed, e.g. committed, pasted or logged
- a bug or policy mistake lets a teacher or student read another class's data
- student data, a downloaded file or a screenshot is sent to the wrong person
- data is deleted that should not have been (a prune, a purge, a bad migration)
- a provider (Supabase, Cloudflare) reports a breach on their side

**When unsure, treat it as an incident and start the log.** Deciding later that it was nothing costs little. Starting late costs the 72 hours.

## The clock

The clock starts **when anyone involved realizes it may be an incident**, not when the operator confirms it.

| By | Do |
|---|---|
| **At once** | **Contain** (below). Start the incident log. |
| **24 hours** | **Assess** (below): what data, whose, how many, which schools, is it still exposed, could it cause serious harm? |
| **48 hours** | **Tell each affected school's** privacy contact, even if the facts are incomplete. The signed agreement promises 72 hours at the latest ([school-authorization-template.md](school-authorization-template.md) §6); 48 leaves a margin. |
| **72 hours** | **If the breach is notifiable** (likely to cause serious harm), **notify the NZ Privacy Commissioner** through NotifyUs (privacy.org.nz/notifyus). The law says "as soon as practicable", and the Commissioner's stated expectation is no later than 72 hours. **Not notifying a notifiable breach is an offence.** |
| **As soon as practicable** | **Tell affected students and families**, normally together with the school, which knows its families and may want to send the message itself. If the harm could be imminent (e.g. someone is in danger), call **111 first**. |
| **US schools** | Follow the school's or district's agreement, and ask counsel which state law applies. Deadlines vary by state. |

**Serious harm.** Under the Privacy Act, judge whether serious harm is likely by:
- how sensitive the data is
- who has it
- whether it is protected, e.g. encrypted
- what has already been done to contain it

Data about children weighs towards "serious". If unsure, the Commissioner's office takes calls: notifyus@privacy.org.nz · 0800 803 909.

## 1. Contain: stop it getting worse

Use whichever of these fit. Each step is written down in the incident log with the time.

- **Compromised admin account:** change its password, sign out all its sessions, check its two-factor settings and recovery email, then check what it was used for.
- **Exposed Supabase key or password:** rotate it in the Supabase dashboard (API keys / JWT signing keys / database password). Rotating the signing key signs **everyone** out, which is acceptable in an incident. Then update the deployed secrets and redeploy the Edge Functions.
- **A bug exposing data:** take the affected feature offline:
  - roll back the site to the last good deploy in Cloudflare Pages
  - turn off the pilot switch involved, if any (photos, video)
  - if needed, undeploy the Edge Function

  Fix forward afterwards, not under pressure.
- **Data sent to the wrong person:** ask them in writing to delete it and confirm they have. Record the reply.
- **A provider's breach:** follow their notice and rotate anything they say may be exposed.

**Preserve evidence while containing.** Do not delete logs, rows or accounts involved.
- Export the Supabase logs early: the dashboard keeps them only for a short time.
- Keep the relevant `audit_log` rows.
- If the incident involves data that a scheduled cleanup would delete soon, note it, and decide with counsel whether to pause that cleanup.

## 2. Assess: work out what happened

Answer, and write down:

1. **What data:** which tables or files: names, emails, answers, grades, photos, help messages? Use [data-map.md](data-map.md) as the list.
2. **Whose and how many:** which schools, classes, students, teachers?
3. **Who got it:** a stranger, another student, another teacher, nobody known?
4. **Is it still exposed?** Is containment confirmed?
5. **Notifiable?** Is serious harm likely (above)? Record the reasoning either way.

## 3. Notify

- **Schools first.** Use the privacy contact from each school's signed agreement (⟨contact list location⟩). Send what is known, what is being done, and when the next update comes. The message template is below.
- **The Privacy Commissioner**, if notifiable: NotifyUs at privacy.org.nz/notifyus.
- **Students and families**, agreed with the school: what happened, what data, what we are doing, what they can do, and who to contact.
- **Insurer**, if a policy exists (⟨insurer, policy number⟩). Many policies require prompt notice.

## 4. Recover and learn

- Fix the cause, with a test that would have caught it where possible.
- Write a short account: what happened, the timeline, what changed. Keep it with the incident log.
- Update this plan if anything in it was wrong or missing.

## The incident log

**Keep a record of every incident, including ones judged not notifiable.** The Commissioner may ask how the decision was made. Each entry holds:
- when it was found, and by whom
- what happened
- each containment step, with times
- the assessment and the notifiable decision, with reasons
- who was told, and when
- what changed afterwards

Kept at: ⟨location, e.g. a private folder outside this public repository⟩.

## Contacts

| Who | How |
|---|---|
| Incident lead | The operator, ⟨name, phone, email⟩ |
| Backup if the operator is unreachable | ⟨name, or "none yet" — see counsel question (c)⟩ |
| NZ Privacy Commissioner | privacy.org.nz/notifyus · notifyus@privacy.org.nz · 0800 803 909 |
| Supabase support | ⟨dashboard support link / plan⟩ |
| Cloudflare support | ⟨dashboard support link⟩ |
| Counsel | ⟨name, contact⟩ |
| Insurer | ⟨if any⟩ |
| Each school's privacy contact | From its signed authorization (⟨location⟩) |

## Message to a school (template)

> **Subject: Data incident affecting ⟨school⟩ students — initial notice**
>
> On ⟨date and time⟩ we found ⟨one-sentence description⟩. It may affect ⟨what data⟩ for ⟨how many⟩ of your students in ⟨classes⟩.
>
> We have ⟨containment steps taken⟩. We are still working out ⟨what is not yet known⟩.
>
> We will update you by ⟨time⟩. If we judge it likely to cause serious harm, we will notify the Privacy Commissioner, and we would like to agree with you how families are told.
>
> Contact: ⟨operator name, phone, email⟩

## Open questions for counsel

- (a) Is 48 hours to schools and 72 to the Commissioner the right pair, or should the signed agreement promise something shorter?
- (b) For US schools, which notice rules apply to a NZ operator, and should their agreements set the deadline instead?
- (c) A one-person operator has no backup. Is "none yet" acceptable for a small pilot, and what would counsel expect before more schools join?
- (d) Who tells families: the platform, the school, or both together?
