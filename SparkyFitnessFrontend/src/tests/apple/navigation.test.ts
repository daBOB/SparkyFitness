import { Home } from 'lucide-react';
import { activeTab, splitTabs } from '@/apple/navigation';

const tab = (value: string) => ({ value, label: value, icon: Home });
const values = (tabs: { value: string }[]) => tabs.map((t) => t.value);

describe('splitTabs', () => {
  it('keeps the daily pages in the menu and the rest under More', () => {
    const { main, more } = splitTabs(
      ['/', '/journal', '/reports', '/checkin', '/medications', '/admin'].map(
        tab
      )
    );
    expect(values(main)).toEqual(['/', '/checkin', '/medications', '/reports']);
    expect(values(more)).toEqual(['/journal', '/admin']);
  });

  it('never adds a page the person may not open', () => {
    const { main, more } = splitTabs([tab('/checkin'), tab('/symptoms')]);
    expect(values(main)).toEqual(['/checkin']);
    expect(values(more)).toEqual(['/symptoms']);
  });

  it('puts unknown new pages under More', () => {
    expect(values(splitTabs([tab('/'), tab('/brand-new')]).more)).toEqual([
      '/brand-new',
    ]);
  });
});

describe('activeTab', () => {
  const tabs = ['/', '/reports', '/foods'].map(tab);
  it.each([
    ['/', '/'],
    ['/reports', '/reports'],
    ['/reports/sleep', '/reports'],
    ['/foods', '/foods'],
  ])('finds the page for %s', (path, value) => {
    expect(activeTab(tabs, path)?.value).toBe(value);
  });
  it('does not fall back to the start page', () => {
    expect(activeTab(tabs, '/reportsx')).toBeUndefined();
  });
});
