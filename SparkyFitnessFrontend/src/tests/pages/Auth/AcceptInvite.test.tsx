import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AcceptInvite from '@/pages/Auth/AcceptInvite';
import { registerUser } from '@/api/Auth/auth';
import { useAuth } from '@/hooks/useAuth';

jest.mock('react-i18next', () =>
  jest.requireActual('@/tests/mocks/reactI18next')
);
jest.mock('@/api/Auth/auth', () => ({ registerUser: jest.fn() }));
jest.mock('@/hooks/useAuth', () => ({ useAuth: jest.fn() }));

const signIn = jest.fn();
const EMAIL = 'new@example.test';
const TOKEN = `${btoa(JSON.stringify({ email: EMAIL, exp: 1 }))
  .replace(/\+/g, '-')
  .replace(/\//g, '_')
  .replace(/=+$/, '')}.${'s'.repeat(43)}`;
const INCOMPLETE = 'This invite link is incomplete. Ask for a new one.';

function open(hash: string, auth: Record<string, unknown> = {}) {
  window.history.replaceState(null, '', `/invite${hash}`);
  jest.mocked(useAuth).mockReturnValue({
    user: null,
    loading: false,
    signIn,
    ...auth,
  } as unknown as ReturnType<typeof useAuth>);
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AcceptInvite />
    </QueryClientProvider>
  );
}

function submit(password = 'test-password-123') {
  fireEvent.change(screen.getByLabelText('Name'), {
    target: { value: 'New Person' },
  });
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: password },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
}

describe('AcceptInvite', () => {
  afterEach(() => jest.clearAllMocks());

  it('registers the invited address and signs in', async () => {
    jest.mocked(registerUser).mockResolvedValue({
      message: '',
      userId: 'user-2',
      role: 'user',
      fullName: 'New Person',
    });
    open(`#${TOKEN}`);
    expect(screen.getByLabelText('Email')).toHaveValue(EMAIL);
    expect(screen.getByLabelText('Email')).toHaveAttribute('readonly');
    submit();
    await waitFor(() =>
      expect(signIn).toHaveBeenCalledWith(
        'user-2',
        'user-2',
        EMAIL,
        'user',
        true,
        'New Person'
      )
    );
    expect(registerUser).toHaveBeenCalledWith(
      EMAIL,
      'test-password-123',
      'New Person',
      TOKEN
    );
  });

  it('takes the token out of the address bar', () => {
    open(`#${TOKEN}`);
    expect(window.location.hash).toBe('');
    expect(window.location.pathname).toBe('/invite');
  });

  it('never tells someone who just registered to sign out', async () => {
    jest.mocked(registerUser).mockResolvedValue({
      message: '',
      userId: 'user-2',
      role: 'user',
      fullName: 'New Person',
    });
    open(`#${TOKEN}`);
    // The next page loads lazily, so this one stays up after signing in.
    signIn.mockImplementationOnce(() =>
      jest.mocked(useAuth).mockReturnValue({
        user: { id: 'user-2' },
        loading: false,
        signIn,
      } as unknown as ReturnType<typeof useAuth>)
    );
    submit();
    await waitFor(() => expect(signIn).toHaveBeenCalled());
    await waitFor(() =>
      expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
    );
    expect(
      screen.queryByText(/You are already signed in/)
    ).not.toBeInTheDocument();
  });

  it('still knows the invite after a reload', () => {
    open(`#${TOKEN}`).unmount();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AcceptInvite />
      </QueryClientProvider>
    );
    expect(screen.getByLabelText('Email')).toHaveValue(EMAIL);
  });

  it.each(['', '#abc', `#${TOKEN.slice(0, -5)}`, `#!!!.${'s'.repeat(43)}`])(
    'explains an incomplete link (%#)',
    (hash) => {
      open(hash);
      expect(screen.getByText(INCOMPLETE)).toBeInTheDocument();
      expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();
    }
  );

  it('accepts the full link pasted into the same tab', () => {
    open('#abc');
    act(() => {
      window.history.replaceState(null, '', `/invite#${TOKEN}`);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.getByLabelText('Email')).toHaveValue(EMAIL);
  });

  it('offers no form to someone who is signed in', () => {
    open(`#${TOKEN}`, { user: { id: 'admin-1' } });
    expect(
      screen.getByText(
        'You are already signed in. Open this link in a private window or sign out first.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();
  });

  it.each([
    [
      {
        status: 400,
        message: 'Signups are currently disabled by the administrator.',
      },
      'This invite link is no longer valid. Ask for a new one.',
    ],
    [
      { status: 422, code: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL' },
      'This address already has an account. Sign in instead.',
    ],
    [
      { code: '23505' },
      'This address already has an account. Sign in instead.',
    ],
    [{ status: 500 }, 'The account could not be created. Please try again.'],
  ])('explains a refusal and keeps the name (%#)', async (error, message) => {
    jest.mocked(registerUser).mockRejectedValue(error);
    open(`#${TOKEN}`);
    submit();
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByLabelText('Name')).toHaveValue('New Person');
    expect(signIn).not.toHaveBeenCalled();
  });

  it('refuses a short password before sending it', () => {
    open(`#${TOKEN}`);
    submit('short');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Use at least 8 characters.'
    );
    expect(registerUser).not.toHaveBeenCalled();
  });

  it('asks for email confirmation where the server requires it', async () => {
    jest.mocked(registerUser).mockResolvedValue({
      message: '',
      userId: 'user-2',
      role: 'user',
      fullName: 'New Person',
      emailVerificationRequired: true,
    });
    open(`#${TOKEN}`);
    submit();
    expect(
      await screen.findByText(
        'Account created. Confirm your email address, then sign in.'
      )
    ).toBeInTheDocument();
    expect(signIn).not.toHaveBeenCalled();
  });
});
