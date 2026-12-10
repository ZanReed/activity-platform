/**
 * One button per sign-in provider (design D4, docs/design/microsoft-sign-in.md).
 * Every FIRST-time sign-in surface renders this, so a new surface cannot ship
 * Google-only. "Sign in again" buttons are single on purpose: they call
 * `signInAgain`, which reuses the provider this browser last chose.
 *
 * While only one provider is offered (MICROSOFT_SIGN_IN_LIVE false) this
 * renders exactly the one button the surface had before, with no wrapper, so
 * the surface looks unchanged.
 */
import { providerLabel, SIGN_IN_PROVIDERS, type SignInProvider } from '../lib/authProviders';

export interface SignInButtonsProps {
  /** Called with the provider the person chose. */
  onChoose: (provider: SignInProvider) => void;
  /** "Sign in" → "Sign in with Microsoft" / "Sign in with Google". */
  verb: string;
  /** The label when only one provider is offered, if the surface's copy is
   * not `${verb} with <provider>` (e.g. "Try again"). */
  singleLabel?: string;
  /** Classes for each button. */
  className?: string;
  disabled?: boolean;
  /** `submit` for a form's buttons (the landing page's code form). */
  type?: 'button' | 'submit';
  /** Tests only; surfaces use the live list. */
  providers?: readonly SignInProvider[];
}

export function SignInButtons({
  onChoose,
  verb,
  singleLabel,
  className,
  disabled,
  type = 'button',
  providers = SIGN_IN_PROVIDERS,
}: SignInButtonsProps) {
  const single = providers.length === 1;
  // Stacked, a top margin belongs to the group, not to every button.
  const classes = (className ?? '').split(/\s+/).filter(Boolean);
  const margin = classes.filter((c) => /^mt-/.test(c)).join(' ');
  const buttonClass = single ? className : classes.filter((c) => !/^mt-/.test(c)).join(' ');
  const buttons = providers.map((p) => (
    <button
      key={p}
      type={type}
      disabled={disabled}
      className={buttonClass}
      data-provider={p}
      onClick={() => onChoose(p)}
    >
      {single && singleLabel ? singleLabel : providerLabel(verb, p)}
    </button>
  ));
  if (single) return buttons[0] ?? null;
  return (
    <div className={`flex flex-col gap-2 ${margin}`.trim()} data-sign-in-buttons="">
      {buttons}
    </div>
  );
}
