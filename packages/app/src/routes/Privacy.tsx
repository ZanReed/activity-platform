// Public privacy policy page (no auth). Ruling D7/3.2A: the student-side
// fineprint and the auth screens need a real URL to point at.
//
// SOURCE OF TRUTH: docs/compliance/privacy-policy.md — this page is its
// rendered form. Update BOTH together and bump POLICY_VERSION; the guard test
// (privacy.version.test.ts) pins a hash of this page's text, the doc and the
// class age statements per version, so a wording change without a bump fails.
// Placeholder ⟨…⟩ values in the doc render here as "(to be finalized)" —
// they must be resolved before any real student signs in.

import { POLICY_VERSION } from '../lib/policyVersion';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold text-ink">{title}</h2>
      <div className="mt-3 space-y-3 text-strong">{children}</div>
    </section>
  );
}

export default function Privacy() {
  return (
    <main className="min-h-screen bg-surface p-8 print:p-0">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-bold text-ink">Privacy Policy</h1>
        <p className="mt-2 text-sm text-muted">
          Version {POLICY_VERSION} · Draft pending district review · Effective
          date and operator contact to be finalized
        </p>

        <div className="mt-6 rounded-lg border border-line bg-canvas p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-ink">The short version</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-strong">
            <li>
              We store the minimum needed to run class activities: your school
              email, your name as Google or Microsoft provides it, which
              classes you joined, and the answers you submit.
            </li>
            <li>
              Your teacher sees your work. We don't sell data, show ads, or
              track you across the web. There are no third-party trackers.
            </li>
            <li>
              Answer keys never leave the server — checking happens there.
            </li>
            <li>
              When your class ends and the retention window passes, your work
              is deleted on a schedule.
            </li>
          </ul>
        </div>

        <Section title="Who can use this">
          <p>
            Student accounts are for students whose school uses the platform
            with them. Your teacher confirms one of two things when they
            create a class: that everyone in the class is{' '}
            <span className="font-medium">13 or older</span>, or that the class
            includes students <span className="font-medium">under 13</span> and
            the school has authorized them to use it. If you're under 13 and
            your teacher hasn't told you your class is set up for this, don't
            sign in — ask your teacher first.
          </p>
          <p>
            For a student under 13, the school's authorization is the
            permission we rely on, and we use their information only for
            schoolwork.
          </p>
        </Section>

        <Section title="What we collect">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <span className="font-medium">School email + display name</span>{' '}
              — from Google or Microsoft sign-in, so you can sign in and your teacher
              recognizes your work.
            </li>
            <li>
              <span className="font-medium">Class memberships</span> —
              created when you join a class with a join code.
            </li>
            <li>
              <span className="font-medium">
                Your responses, scores, and attempt counts
              </span>{' '}
              — the classwork itself, for your teacher to review.
            </li>
            <li>
              <span className="font-medium">Photos of your working on paper</span>{' '}
              — only if you choose to add one, and only where your teacher has
              photo answers turned on. Location and other hidden photo data are
              removed. Only you and your teacher can see it. It is deleted at
              most 30 days after your teacher releases the grade on it.
            </li>
            <li>
              <span className="font-medium">Your IP address</span> — used only
              to stop automated abuse when an activity or class link is looked
              up before sign-in. The server counts requests for one minute, in
              memory. It is not saved in our database, and nothing records your
              browser type.
            </li>
          </ul>
          <p>
            We do <span className="font-medium">not</span> collect: age or
            birthdate, location, contacts, photos of you (only the photos of
            your working described above), browsing history, or anything from
            your Google or Microsoft account beyond your email, your name and
            the basic account details sign-in sends with them (such as your
            account ID). Cookies
            are used only to keep you signed in.
          </p>
        </Section>

        <Section title="Who sees what">
          <p>
            Your teacher sees your name and school email, your responses,
            scores, and grades for their own classes — not other teachers'
            classes. (The email is how the roster identifies you when Google or
            Microsoft supplies no display name.) Your teacher can download a
            spreadsheet of their class's names, school emails, scores and
            grades to keep in the school's gradebook; that copy is kept under
            your school's own records policy, not ours. Other students see nothing of yours.
            The platform operator can access the database for maintenance and
            security; that access is logged. Data is stored with Supabase
            (database and sign-in) and Cloudflare (page hosting), who process
            it for us and have no right to use it otherwise. Nobody else — no
            sale, no ads, no data brokers.
          </p>
        </Section>

        <Section title="Your choices">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              See, export, or delete your work: ask your teacher, or contact
              the operator <span className="text-muted">(contact to be finalized)</span>.
              Deletion follows the retention policy — submitted classwork may
              be kept for the school's records window, then purged.
            </li>
            <li>
              After you leave (your class ends, or you're removed), your name
              and school email stay attached to your submitted work for as
              long as that work is kept — up to about 400 days — because
              school records need to say whose work they are. Then the account
              and the work are purged together.
            </li>
            <li>
              On shared computers, use the sign-out button in the account menu
              — it clears everything stored on that machine.
            </li>
          </ul>
        </Section>

        <Section title="Changes">
          <p>
            If this policy changes in a way that matters, the version string at
            the top changes and teachers are notified before students see the
            new terms.
          </p>
        </Section>
      </div>
    </main>
  );
}
