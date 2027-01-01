import type { TFunction } from 'i18next';
import type { LucideIcon } from 'lucide-react';
import { BarChart3, Moon, Pill, Utensils } from 'lucide-react';

export interface NavTab {
  value: string;
  label: string;
  icon: LucideIcon;
}

const MAIN_PAGES = ['/', '/checkin', '/medications', '/reports'];

/**
 * Splits the pages the person may open into the menu and the More page. Pages
 * only ever come from `tabs`, so hidden modules and family permissions hold
 * here too, and a page added by an update shows up under More.
 */
export function splitTabs(tabs: NavTab[]): { main: NavTab[]; more: NavTab[] } {
  return {
    main: MAIN_PAGES.flatMap((page) => tabs.filter((t) => t.value === page)),
    more: tabs.filter((t) => !MAIN_PAGES.includes(t.value)),
  };
}

/** The tab a path belongs to, including its sub-pages. */
export const activeTab = (
  tabs: NavTab[],
  pathname: string
): NavTab | undefined =>
  tabs.find(
    ({ value }) =>
      pathname === value || (value !== '/' && pathname.startsWith(`${value}/`))
  );

/** The daily pages under the names and icons of this look. */
export function renameMainTab(tab: NavTab, t: TFunction): NavTab {
  switch (tab.value) {
    case '/':
      return { ...tab, label: t('appleLook.nav.food', 'Food'), icon: Utensils };
    case '/checkin':
      return {
        ...tab,
        label: t('appleLook.nav.checkin', 'Sleep & mood'),
        icon: Moon,
      };
    case '/medications':
      return {
        ...tab,
        label: t('appleLook.nav.medication', 'Medication'),
        icon: Pill,
      };
    case '/reports':
      return {
        ...tab,
        label: t('appleLook.nav.reports', 'Reports'),
        icon: BarChart3,
      };
    default:
      return tab;
  }
}
