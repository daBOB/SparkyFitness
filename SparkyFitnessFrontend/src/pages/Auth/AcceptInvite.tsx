import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import PasswordToggle from '@/components/PasswordToggle';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAcceptInviteMutation } from '@/hooks/Auth/useAuth';
import useToggle from '@/hooks/use-toggle';
import { useAuth } from '@/hooks/useAuth';

const MIN_PASSWORD_LENGTH = 8;
// A base64url SHA-256 signature. A shorter one means the link was cut off.
const SIGNATURE_LENGTH = 43;

/** The address in the link, for display only: the server checks the signature. */
function invitedEmail(token: string): string | null {
  const [payload = '', signature = ''] = token.split('.');
  if (signature.length !== SIGNATURE_LENGTH) return null;
  try {
    const bytes = Uint8Array.from(
      atob(payload.replace(/-/g, '+').replace(/_/g, '/')),
      (char) => char.charCodeAt(0)
    );
    const { email } = JSON.parse(new TextDecoder().decode(bytes));
    return typeof email === 'string' ? email : null;
  } catch {
    return null;
  }
}

// The history entry keeps the token, so a reload still knows the invite.
const currentToken = (): string =>
  window.location.hash.slice(1) || window.history.state?.invite || '';

const AcceptInvite = () => {
  const { t } = useTranslation();
  const { user, loading, signIn } = useAuth();
  const [token, setToken] = useState(currentToken);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [confirmEmail, setConfirmEmail] = useState(false);
  const [signedUp, setSignedUp] = useState(false);
  const { isToggled: showPassword, toggleHandler } = useToggle();
  const { mutateAsync: acceptInvite, isPending } = useAcceptInviteMutation();

  useEffect(() => {
    const hideToken = () =>
      window.history.replaceState(
        { ...window.history.state, invite: currentToken() },
        '',
        window.location.pathname
      );
    // Opening another invite link in this tab changes only the part after '#'.
    const takeToken = () => {
      setToken(currentToken());
      setProblem(null);
      hideToken();
    };
    hideToken();
    window.addEventListener('hashchange', takeToken);
    return () => window.removeEventListener('hashchange', takeToken);
  }, []);

  const email = invitedEmail(token);

  const explain = (error: unknown) => {
    const { status, code } = (error ?? {}) as {
      status?: number;
      code?: string;
    };
    if (code === '23505' || code?.startsWith('USER_ALREADY_EXISTS')) {
      return t(
        'accountInvite.accountExists',
        'This address already has an account. Sign in instead.'
      );
    }
    if (status === 400) {
      return t(
        'accountInvite.noLongerValid',
        'This invite link is no longer valid. Ask for a new one.'
      );
    }
    return t(
      'accountInvite.registerFailed',
      'The account could not be created. Please try again.'
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email) return;
    if (password.length < MIN_PASSWORD_LENGTH) {
      setProblem(
        t('accountInvite.passwordTooShort', {
          count: MIN_PASSWORD_LENGTH,
          defaultValue: 'Use at least {{count}} characters.',
        })
      );
      return;
    }
    setProblem(null);
    try {
      const account = await acceptInvite({
        email,
        password,
        fullName: name.trim(),
        token,
      });
      if (account.emailVerificationRequired) {
        setConfirmEmail(true);
      } else {
        setSignedUp(true);
        signIn(
          account.userId,
          account.userId,
          email,
          account.role || 'user',
          true,
          account.fullName
        );
      }
    } catch (error) {
      setProblem(explain(error));
    }
  };

  // After signing up, this page stays until the next one has loaded.
  if (loading || signedUp) return null;

  let notice: string | null = null;
  if (confirmEmail) {
    notice = t(
      'accountInvite.confirmEmail',
      'Account created. Confirm your email address, then sign in.'
    );
  } else if (user) {
    notice = t(
      'accountInvite.alreadySignedIn',
      'You are already signed in. Open this link in a private window or sign out first.'
    );
  } else if (!email) {
    notice = t(
      'accountInvite.incomplete',
      'This invite link is incomplete. Ask for a new one.'
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">SparkyFitness</CardTitle>
          <CardDescription>
            {notice ??
              t(
                'accountInvite.welcome',
                'You have been invited. Choose a name and a password.'
              )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!notice && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="invite-email">
                  {t('accountInvite.email', 'Email')}
                </Label>
                <Input
                  id="invite-email"
                  type="email"
                  value={email ?? ''}
                  readOnly
                  autoComplete="username"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="invite-name">
                  {t('accountInvite.name', 'Name')}
                </Label>
                <Input
                  id="invite-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoComplete="name"
                />
              </div>
              <div className="space-y-2 relative">
                <Label htmlFor="invite-password">
                  {t('accountInvite.password', 'Password')}
                </Label>
                <Input
                  id="invite-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                />
                <PasswordToggle
                  showPassword={showPassword}
                  passwordToggleHandler={toggleHandler}
                />
              </div>
              {problem && (
                <p
                  role="alert"
                  className="text-sm text-red-600 dark:text-red-400"
                >
                  {problem}
                </p>
              )}
              <Button type="submit" className="w-full" disabled={isPending}>
                {t('accountInvite.createAccount', 'Create account')}
              </Button>
            </form>
          )}
          <div className="text-center text-sm">
            <a href="/" className="font-medium text-primary hover:underline">
              {user
                ? t('accountInvite.backToApp', 'Back to the app')
                : t('accountInvite.signIn', 'Sign in')}
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AcceptInvite;
