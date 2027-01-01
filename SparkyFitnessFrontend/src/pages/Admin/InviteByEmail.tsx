import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useCreateInvite } from '@/hooks/Admin/useUsers';

export const InviteByEmail = () => {
  const { t } = useTranslation();
  const { formatDate } = usePreferences();
  const { mutate, reset, data, error, isPending } = useCreateInvite();
  const [email, setEmail] = useState('');
  const [copied, setCopied] = useState(false);
  const linkRef = useRef<HTMLInputElement>(null);

  const explain = (status?: number) => {
    switch (status) {
      case 409:
        return t(
          'accountInvite.addressTaken',
          'This address already has an account.'
        );
      case 403:
        return t(
          'accountInvite.passwordSignInOff',
          'Password sign-in is turned off on this server.'
        );
      case 400:
        return t('accountInvite.invalidEmail', 'Enter a valid email address.');
      default:
        return t(
          'accountInvite.createFailed',
          'The invite could not be created. Please try again.'
        );
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setCopied(false);
    mutate(email);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(linkRef.current?.value ?? '');
      setCopied(true);
    } catch {
      // No clipboard access, as on plain http: select the link to copy by hand.
      linkRef.current?.focus();
      linkRef.current?.select();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-3 mb-6 space-y-2">
      <Label htmlFor="invite-by-email">
        {t('accountInvite.inviteByEmail', 'Invite someone by email')}
      </Label>
      <div className="flex gap-2">
        <Input
          id="invite-by-email"
          type="email"
          required
          autoComplete="off"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            // A link left on screen could be sent to the wrong person.
            reset();
            setCopied(false);
          }}
        />
        <Button type="submit" disabled={isPending}>
          {t('accountInvite.invite', 'Invite')}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        {t(
          'accountInvite.sendPrivately',
          'Anyone with this link can register with this address. Send it privately.'
        )}
      </p>
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {explain((error as { status?: number }).status)}
        </p>
      )}
      {data && (
        <>
          <div className="flex gap-2">
            <Input
              ref={linkRef}
              readOnly
              value={data.link}
              aria-label={t('accountInvite.link', 'Invite link')}
              onFocus={(e) => e.target.select()}
            />
            <Button type="button" variant="outline" onClick={copyLink}>
              {copied
                ? t('accountInvite.copied', 'Copied')
                : t('accountInvite.copy', 'Copy')}
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            {t('accountInvite.validUntil', {
              date: formatDate(new Date(data.expiresAt)),
              defaultValue: 'Valid until {{date}}',
            })}
          </p>
        </>
      )}
    </form>
  );
};
