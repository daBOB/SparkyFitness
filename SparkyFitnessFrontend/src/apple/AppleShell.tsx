import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { Ellipsis } from 'lucide-react';
import GlobalNotificationIcon from '@/components/GlobalNotificationIcon';
import GlobalSyncButton from '@/components/GlobalSyncButton';
import ProfileSwitcher from '@/components/ProfileSwitcher';
import { Button } from '@/components/ui/button';
import { useActiveUser } from '@/contexts/ActiveUserContext';
import { cn } from '@/lib/utils';
import { MorePage } from './MorePage';
import { activeTab, renameMainTab, splitTabs, type NavTab } from './navigation';

interface AppleShellProps {
  tabs: NavTab[];
  version: string;
  onSignOut: () => void;
  onShowAboutDialog: () => void;
  onShowNewReleaseDialog: () => void;
  onStartOnboarding?: () => void;
  /** The current page. */
  children: ReactNode;
}

const MORE = '/more';

/** The apple theme's frame: a sidebar on wide screens, a bottom bar on phones. */
export const AppleShell = ({
  tabs,
  onStartOnboarding,
  children,
  ...moreProps
}: AppleShellProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { isActingOnBehalf, activeUserName } = useActiveUser();

  const { main, more } = splitTabs(tabs);
  const moreTab: NavTab = {
    value: MORE,
    label: t('appleLook.nav.more', 'More'),
    icon: Ellipsis,
  };
  const entries = [...main.map((tab) => renameMainTab(tab, t)), moreTab];
  const isMore = pathname === MORE;
  const page = activeTab([...entries, ...more], pathname);
  const current = activeTab(entries, pathname) ?? (page && moreTab);

  const renderEntry = ({ value, label, icon: Icon }: NavTab, side: boolean) => {
    const isCurrent = current?.value === value;
    return (
      <button
        key={value}
        type="button"
        aria-current={isCurrent ? 'page' : undefined}
        onClick={() => navigate(value)}
        className={cn(
          'flex min-h-11 items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          side
            ? 'w-full gap-3 rounded-lg px-3 text-left'
            : 'min-w-0 flex-1 flex-col justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium text-muted-foreground',
          isCurrent &&
            (side ? 'bg-primary text-primary-foreground' : 'text-primary')
        )}
      >
        <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
        <span className={side ? undefined : 'max-w-full truncate'}>
          {label}
        </span>
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-background md:pl-52">
      <nav
        aria-label={t('appleLook.nav.main', 'Main menu')}
        className="fixed inset-y-0 left-0 z-40 hidden w-52 flex-col gap-1 overflow-y-auto border-r bg-(--apple-sidebar) p-3 md:flex"
      >
        <div className="flex items-center gap-2 px-2 pb-4 pt-2 font-bold">
          <img src="/images/SparkyFitness.webp" alt="" className="h-8 w-auto" />
          SparkyFitness
        </div>
        {entries.map((entry) => renderEntry(entry, true))}
      </nav>

      <main className="mx-auto max-w-5xl px-4 pb-28 pt-5 md:px-6 md:pb-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-3xl font-bold tracking-tight">{page?.label}</h1>
          <div className="flex items-center gap-2">
            <ProfileSwitcher />
            {onStartOnboarding && (
              <Button variant="outline" size="sm" onClick={onStartOnboarding}>
                {t('onboarding.completeSetup', 'Complete Setup')}
              </Button>
            )}
            <GlobalNotificationIcon />
            <GlobalSyncButton />
          </div>
        </div>
        {isActingOnBehalf && (
          <p className="mb-4 rounded-2xl bg-card px-4 py-3 font-semibold text-primary">
            {t('appleLook.nav.actingFor', {
              name: activeUserName,
              defaultValue: 'Acting for {{name}}',
            })}
          </p>
        )}
        {isMore ? <MorePage tabs={more} {...moreProps} /> : children}
      </main>

      <nav
        aria-label={t('appleLook.nav.main', 'Main menu')}
        className="apple-safe-area fixed inset-x-0 bottom-0 z-40 border-t bg-card md:hidden"
      >
        <div className="flex px-1">
          {entries.map((entry) => renderEntry(entry, false))}
        </div>
      </nav>
    </div>
  );
};
