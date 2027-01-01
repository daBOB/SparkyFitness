import type { TFunction } from 'i18next';
import type { ThemeSetting } from '@/contexts/ThemeContext';

export function themeLabel(t: TFunction, theme: ThemeSetting): string {
  switch (theme) {
    case 'light':
      return t('appleLook.theme.light', 'Light mode');
    case 'dark':
      return t('appleLook.theme.dark', 'Dark mode');
    case 'system':
      return t('appleLook.theme.system', 'System theme');
    case 'whoop':
      return t('appleLook.theme.whoop', 'WHOOP theme');
    case 'apple':
      return t('appleLook.theme.apple', 'Apple (automatic)');
    case 'apple-light':
      return t('appleLook.theme.appleLight', 'Apple light');
    case 'apple-dark':
      return t('appleLook.theme.appleDark', 'Apple dark');
  }
}
