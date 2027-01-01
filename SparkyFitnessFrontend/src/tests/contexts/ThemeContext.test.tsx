import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ThemeToggle from '@/components/ThemeToggle';
import { ThemeProvider, useIsAppleTheme } from '@/contexts/ThemeContext';

jest.mock('react-i18next', () =>
  jest.requireActual('@/tests/mocks/reactI18next')
);
jest.mock('@/contexts/PreferencesContext', () => ({
  usePreferences: () => ({ loggingLevel: 'ERROR' }),
}));

const root = document.documentElement;
const originalMatchMedia = window.matchMedia;
let deviceDark = false;
let listeners = new Set<(event: MediaQueryListEvent) => void>();

const setDeviceDark = (dark: boolean) =>
  act(() => {
    deviceDark = dark;
    listeners.forEach((fn) => fn({ matches: dark } as MediaQueryListEvent));
  });

const renderTheme = () =>
  render(
    <ThemeProvider>
      <ThemeToggle />
    </ThemeProvider>
  );

describe('ThemeProvider', () => {
  beforeEach(() => {
    localStorage.clear();
    root.className = '';
    deviceDark = false;
    listeners = new Set();
    window.matchMedia = ((media: string) => ({
      media,
      get matches() {
        return deviceDark;
      },
      addEventListener: (_: string, fn: never) => listeners.add(fn),
      removeEventListener: (_: string, fn: never) => listeners.delete(fn),
    })) as unknown as typeof window.matchMedia;
  });

  afterAll(() => {
    window.matchMedia = originalMatchMedia;
  });

  it('uses apple when nothing is saved', () => {
    renderTheme();
    expect(root).toHaveClass('apple');
  });

  it('moves an automatically saved system setting to apple once', () => {
    localStorage.setItem('theme', 'system');
    renderTheme().unmount();
    expect(localStorage.getItem('theme')).toBe('apple');

    localStorage.setItem('theme', 'system');
    renderTheme();
    expect(localStorage.getItem('theme')).toBe('system');
    expect(root).not.toHaveClass('apple');
  });

  it.each(['light', 'dark', 'whoop'])('keeps a saved %s', (saved) => {
    localStorage.setItem('theme', saved);
    renderTheme();
    expect(localStorage.getItem('theme')).toBe(saved);
    expect(root).not.toHaveClass('apple');
  });

  it('follows the device between light and dark', () => {
    renderTheme();
    setDeviceDark(true);
    expect(root).toHaveClass('apple', 'dark');
    setDeviceDark(false);
    expect(root).toHaveClass('apple');
    expect(root).not.toHaveClass('dark');
  });

  it.each([
    ['apple-light', true],
    ['apple-dark', false],
  ])('keeps %s whatever the device does', (saved, device) => {
    localStorage.setItem('theme', saved);
    renderTheme();
    const expectFixed = () => {
      expect(root).toHaveClass('apple');
      expect(root.classList.contains('dark')).toBe(saved === 'apple-dark');
    };
    expectFixed();
    setDeviceDark(device);
    expectFixed();
    expect(localStorage.getItem('theme')).toBe(saved);
  });

  it('reaches every theme with the button, which always names the current one', () => {
    renderTheme();
    const seen = [1, 2, 3, 4, 5].map(() => {
      fireEvent.click(screen.getByRole('button'));
      expect(screen.getByRole('button')).toHaveAccessibleName(/\w/);
      expect(screen.getByRole('button').querySelector('svg')).not.toBeNull();
      return localStorage.getItem('theme');
    });
    expect(seen).toEqual(['light', 'dark', 'whoop', 'system', 'apple']);
  });

  it.each(['apple', 'apple-light', 'apple-dark'])(
    'shows the apple screens with %s, and the button leaves it',
    (saved) => {
      localStorage.setItem('theme', saved);
      const Probe = () => <p>{String(useIsAppleTheme())}</p>;
      render(
        <ThemeProvider>
          <Probe />
          <ThemeToggle />
        </ThemeProvider>
      );
      expect(screen.getByText('true')).toBeInTheDocument();
      expect(screen.getByRole('button')).toHaveAccessibleName(/Apple/);
      expect(screen.getByRole('button').querySelector('svg')).not.toBeNull();
      fireEvent.click(screen.getByRole('button'));
      expect(localStorage.getItem('theme')).toBe('light');
    }
  );

  it('is not apple outside a provider', () => {
    const Probe = () => <p>{String(useIsAppleTheme())}</p>;
    render(<Probe />);
    expect(screen.getByText('false')).toBeInTheDocument();
  });
});
