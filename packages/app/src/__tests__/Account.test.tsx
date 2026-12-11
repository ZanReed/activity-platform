// @vitest-environment jsdom
// Account.test.tsx — /account, a teacher's sign-in methods (D3-A, 0126).
// Mocks only the Supabase client, so the page, lib/signInMethods.ts and the
// calls they make are all real.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';

const h = vi.hoisted(() => ({
  role: 'teacher' as string,
  identities: [] as unknown[],
  getUserIdentities: vi.fn(),
  linkIdentity: vi.fn(),
  unlinkIdentity: vi.fn(),
}));
vi.mock('../lib/supabase', () => ({
  districtHint: '',
  supabase: {
    auth: {
      getUserIdentities: h.getUserIdentities,
      linkIdentity: h.linkIdentity,
      unlinkIdentity: h.unlinkIdentity,
    },
  },
}));
vi.mock('../lib/studentAuth', () => ({ signOutEverything: vi.fn() }));
vi.mock('../lib/SessionContext', () => ({
  useSession: () => ({ session: { user: { id: 't' } }, loading: false, role: h.role, roleStatus: 'ready', retryRole: vi.fn() }),
}));

const { default: Account } = await import('../routes/Account');

const ident = (provider: string, email: string) => ({
  identity_id: `${provider}-${email}`,
  id: email,
  user_id: 't',
  provider,
  identity_data: { email },
});
const GOOGLE = ident('google', 'me@gmail.example');
const AZURE = ident('azure', 'me@school.example');

function open(at = '/account') {
  window.history.replaceState(null, '', at);
  return render(
    <MemoryRouter initialEntries={['/account']}>
      <Routes>
        <Route path="/account" element={<Account />} />
        <Route path="/" element={<p>Home page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}
const list = () => screen.findByRole('list', { name: 'Your sign-in methods' });

beforeEach(() => {
  h.role = 'teacher';
  h.identities = [GOOGLE];
  h.getUserIdentities.mockImplementation(() => Promise.resolve({ data: { identities: h.identities }, error: null }));
  h.linkIdentity.mockResolvedValue({ data: {}, error: null });
  h.unlinkIdentity.mockResolvedValue({ data: {}, error: null });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  window.history.replaceState(null, '', '/');
});

describe('/account — sign-in methods', () => {
  it('the only sign-in cannot be removed; an old password identity does not count as another', async () => {
    h.identities = [GOOGLE, ident('email', 'me@gmail.example')];
    open();
    expect(within(await list()).getAllByRole('listitem')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /^Remove/ })).toBeNull();
    expect(screen.getByText(/your only sign-in/)).toBeInTheDocument();
  });

  it('Add Microsoft links with the name scope, the account picker, and this page as the way back', async () => {
    open();
    await list();
    fireEvent.click(screen.getByRole('button', { name: 'Add Microsoft' }));
    await waitFor(() => expect(h.linkIdentity).toHaveBeenCalledTimes(1));
    expect(h.linkIdentity).toHaveBeenCalledWith({
      provider: 'azure',
      options: {
        redirectTo: `${window.location.origin}/account?added=azure`,
        queryParams: { prompt: 'select_account' },
        scopes: 'openid profile email',
      },
    });
  });

  it('Add Google sends no Microsoft scopes', async () => {
    open();
    await list();
    fireEvent.click(screen.getByRole('button', { name: 'Add Google' }));
    await waitFor(() => expect(h.linkIdentity).toHaveBeenCalledTimes(1));
    expect(h.linkIdentity.mock.calls[0]?.[0].options).not.toHaveProperty('scopes');
  });

  it('the return trip says it worked and clears the address', async () => {
    h.identities = [GOOGLE, AZURE];
    open('/account?added=azure');
    await list();
    expect(screen.getByText('Microsoft sign-in added.')).toBeInTheDocument();
    await waitFor(() => expect(window.location.search).toBe(''));
  });

  it('does not claim an add the list does not show', async () => {
    open('/account?added=azure');
    await list();
    await waitFor(() => expect(window.location.search).toBe(''));
    expect(screen.queryByText('Microsoft sign-in added.')).toBeNull();
  });

  it('coming Back from the provider re-enables the Add buttons', async () => {
    open();
    await list();
    fireEvent.click(screen.getByRole('button', { name: 'Add Microsoft' }));
    await waitFor(() => expect(h.linkIdentity).toHaveBeenCalled());
    expect(screen.getByRole('button', { name: 'Add Microsoft' })).toBeDisabled();
    fireEvent(window, new Event('pageshow'));
    expect(screen.getByRole('button', { name: 'Add Microsoft' })).toBeEnabled();
  });

  it.each([
    ['query', '?added=azure&error=server_error&error_code=identity_already_exists'],
    ['hash', '?added=azure#error=server_error&error_code=identity_already_exists'],
  ])('a sign-in that already has its own account is explained, and never reported as added (%s)', async (_form, tail) => {
    h.identities = [GOOGLE, AZURE];
    open(`/account${tail}`);
    await list();
    expect(screen.getByRole('alert')).toHaveTextContent(/already belongs to an account here/);
    expect(screen.queryByText('Microsoft sign-in added.')).toBeNull();
    await waitFor(() => expect(window.location.href).not.toContain('error'));
  });

  it('the linking switch being off is said plainly, and the buttons come back', async () => {
    h.linkIdentity.mockResolvedValue({ data: {}, error: { message: 'x', code: 'manual_linking_disabled' } });
    open();
    await list();
    fireEvent.click(screen.getByRole('button', { name: 'Add Microsoft' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/isn’t switched on yet/);
    expect(screen.getByRole('button', { name: 'Add Microsoft' })).toBeEnabled();
  });

  it('Remove asks first, removes THAT one, and reloads the list', async () => {
    h.identities = [GOOGLE, AZURE];
    open();
    await list();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Google (me@gmail.example)' }));
    expect(h.unlinkIdentity).not.toHaveBeenCalled();
    h.identities = [AZURE];
    fireEvent.click(await screen.findByRole('button', { name: 'Remove sign-in' }));
    await waitFor(() => expect(h.unlinkIdentity).toHaveBeenCalledWith(GOOGLE));
    await waitFor(() => expect(screen.getAllByRole('listitem').length).toBeGreaterThan(0));
    await waitFor(() => expect(within(screen.getByRole('list', { name: 'Your sign-in methods' })).queryByText('me@gmail.example')).toBeNull());
    expect(screen.getByText('Google (me@gmail.example) removed.')).toBeInTheDocument();
  });

  it('a failed removal stays in the dialog and keeps the sign-in', async () => {
    h.identities = [GOOGLE, AZURE];
    h.unlinkIdentity.mockResolvedValue({ data: null, error: { message: 'boom' } });
    open();
    await list();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Microsoft (me@school.example)' }));
    const dialog = await screen.findByRole('alertdialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove sign-in' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/was not removed/);
    expect(screen.getByText('me@school.example')).toBeInTheDocument();
  });

  it('a load failure offers Try again', async () => {
    h.getUserIdentities.mockResolvedValueOnce({ data: null, error: { message: 'down' } });
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    open();
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await list()).toBeInTheDocument();
    quiet.mockRestore();
  });

  it('a student is sent home and nothing is fetched', async () => {
    h.role = 'student';
    open();
    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(h.getUserIdentities).not.toHaveBeenCalled();
  });
});
