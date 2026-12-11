import { NavLink } from 'react-router';
import { signOutEverything } from '../lib/studentAuth';

// The teacher's three top-level pages, linked from each other (author's
// walkthrough bug, 2026-10-14: Classes had no link out at all, and Activities
// reached only the Bank). Rendered on /activities, /classes, /bank and /account —
// the editor and its sub-pages are focused workspaces with their own back
// links, ruled 2026-10-14. Labels match Home's hub buttons so a teacher reads
// one vocabulary everywhere. "Sign-in methods" (D3-A) sits with Sign out: it is
// about the account, not a fourth place to work. Guard: __tests__/TeacherNav.test.tsx.
export const TEACHER_NAV_LINKS = [
    { to: '/activities', label: 'My activities' },
    { to: '/classes', label: 'My classes' },
    { to: '/bank', label: 'Activity Bank' },
] as const;

const navClass = ({ isActive }: { isActive: boolean }) =>
    isActive
        ? 'font-semibold text-ink'
        : 'font-medium text-muted underline-offset-2 hover:text-strong hover:underline';

// signOutEverything, not supabase.auth.signOut (ruling S6-6, same as Home).
// RequireAuth bounces the now-signed-out page to "/".
async function signOut() {
    try {
        await signOutEverything();
    } catch (error) {
        console.error('Sign-out failed:', error);
    }
}

export function TeacherNav() {
    return (
        <nav
        aria-label="Teacher pages"
        className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3 text-sm"
        >
        <ul className="flex flex-wrap items-center gap-3 whitespace-nowrap">
        {TEACHER_NAV_LINKS.map((l) => (
            <li key={l.to}>
            <NavLink
            to={l.to}
            end
            className={navClass}
            >
            {l.label}
            </NavLink>
            </li>
        ))}
        </ul>
        <div className="flex flex-wrap items-center gap-3 whitespace-nowrap">
        <NavLink to="/account" end className={navClass}>
        Sign-in methods
        </NavLink>
        <button
        type="button"
        onClick={() => void signOut()}
        className="font-medium text-muted underline-offset-2 hover:text-strong hover:underline"
        >
        Sign out
        </button>
        </div>
        </nav>
    );
}
