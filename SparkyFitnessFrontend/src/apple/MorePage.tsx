import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Code,
  Heart,
  Info,
  Languages,
  LogOut,
  Palette,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useTheme, type ThemeSetting } from '@/contexts/ThemeContext';
import { ListGroup, ListRow } from './ListRow';
import type { NavTab } from './navigation';
import { themeLabel } from './themeLabel';

const THEMES: ThemeSetting[] = [
  'apple',
  'apple-light',
  'apple-dark',
  'light',
  'dark',
  'whoop',
  'system',
];

interface MorePageProps {
  tabs: NavTab[];
  version: string;
  onSignOut: () => void;
  onShowAboutDialog: () => void;
  onShowNewReleaseDialog: () => void;
}

/** Everything that has no place in the menu. */
export const MorePage = ({
  tabs,
  version,
  onSignOut,
  onShowAboutDialog,
  onShowNewReleaseDialog,
}: MorePageProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const isAdmin = tabs.some((tab) => tab.value === '/admin');

  return (
    <div className="space-y-6">
      {tabs.length > 0 && (
        <ListGroup>
          {tabs.map(({ value, label, icon }) => (
            <ListRow
              key={value}
              label={label}
              icon={icon}
              chevron
              onClick={() => navigate(value)}
            />
          ))}
          {isAdmin && (
            <ListRow
              label={t(
                'accountInvite.inviteByEmail',
                'Invite someone by email'
              )}
              icon={UserPlus}
              chevron
              onClick={() => navigate('/admin/user-management')}
            />
          )}
        </ListGroup>
      )}

      <ListGroup>
        <ListRow
          label={t('appleLook.more.appearance', 'Appearance')}
          icon={Palette}
          value={
            <Select
              value={theme}
              onValueChange={(next) => setTheme(next as ThemeSetting)}
            >
              <SelectTrigger
                aria-label={t('appleLook.more.appearance', 'Appearance')}
                className="h-11 border-none bg-transparent"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {THEMES.map((option) => (
                  <SelectItem key={option} value={option}>
                    {themeLabel(t, option)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          }
        />
        <ListRow
          label={t('auth.signOut', 'Sign Out')}
          icon={LogOut}
          onClick={onSignOut}
        />
      </ListGroup>

      <ListGroup title="SparkyFitness">
        <ListRow
          label={t('appleLook.more.about', 'About')}
          value={version && `v${version}`}
          icon={Info}
          onClick={onShowAboutDialog}
        />
        <ListRow
          label={t('release.whatsNew', "What's New")}
          icon={Sparkles}
          onClick={onShowNewReleaseDialog}
        />
        <ListRow
          label={t('layout.docs', 'Docs')}
          icon={BookOpen}
          href="https://codewithcj.github.io/SparkyFitness/"
        />
        <ListRow
          label={t('layout.translate', 'Translate')}
          icon={Languages}
          href="https://weblate.sparkyfitness.com/engage/sparkyfitness/"
        />
        <ListRow
          label="GitHub"
          icon={Code}
          href="https://github.com/CodeWithCJ/SparkyFitness"
        />
        <ListRow
          label={t('gitHubSponsorButton.sponsor', 'Sponsor')}
          icon={Heart}
          href="https://github.com/sponsors/CodeWithCJ"
        />
      </ListGroup>
    </div>
  );
};
