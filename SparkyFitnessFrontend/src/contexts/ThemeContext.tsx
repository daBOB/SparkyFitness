import { whoopCSSVariables } from '@/lib/sleep/whoop-colors';
import { info } from '@/utils/logging';
import type React from 'react';
import { createContext, useContext, useEffect, useRef, useState } from 'react';

export type ThemeSetting =
  | 'light'
  | 'dark'
  | 'whoop'
  | 'system'
  | 'apple'
  | 'apple-light'
  | 'apple-dark';
type ResolvedTheme = 'light' | 'dark';

interface ThemeContextType {
  theme: ThemeSetting;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: ThemeSetting) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

const isAppleTheme = (theme?: ThemeSetting): boolean =>
  theme?.startsWith('apple') ?? false;

/** False without a provider, so a page rendered on its own keeps its layout. */
export const useIsAppleTheme = (): boolean =>
  isAppleTheme(useContext(ThemeContext)?.theme);

import { usePreferences } from './PreferencesContext';

const getSystemTheme = (): ResolvedTheme => {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }
  return 'light';
};

const APPLE_DEFAULT_KEY = 'theme.appleDefault';

/**
 * The saved theme, or apple for a browser without a choice. Earlier versions
 * saved 'system' on the first visit without asking, so that value counts as no
 * choice once; picked again later, it stays.
 */
const readSavedTheme = (): ThemeSetting => {
  const saved = localStorage.getItem('theme') as ThemeSetting | null;
  const defaulted = localStorage.getItem(APPLE_DEFAULT_KEY) !== null;
  localStorage.setItem(APPLE_DEFAULT_KEY, '1');
  if (saved && (defaulted || saved !== 'system')) return saved;
  localStorage.setItem('theme', 'apple');
  return 'apple';
};

/** Apply WHOOP CSS custom properties to the root element */
const applyWhoopCSS = () => {
  const root = document.documentElement;
  for (const [key, value] of Object.entries(whoopCSSVariables)) {
    root.style.setProperty(key, value);
  }
};

/** Remove WHOOP CSS custom properties from the root element */
const removeWhoopCSS = () => {
  const root = document.documentElement;
  for (const key of Object.keys(whoopCSSVariables)) {
    root.style.removeProperty(key);
  }
};

const resolveTheme = (themeValue: ThemeSetting): ResolvedTheme => {
  if (themeValue === 'system' || themeValue === 'apple') {
    return getSystemTheme();
  }
  return themeValue === 'light' || themeValue === 'apple-light'
    ? 'light'
    : 'dark';
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { loggingLevel } = usePreferences();
  const previousTheme = useRef<ThemeSetting | null>(null);
  const [theme, setThemeState] = useState<ThemeSetting>(() => {
    const initialTheme = readSavedTheme();
    info(
      loggingLevel,
      'ThemeProvider: Initial theme loaded from localStorage:',
      initialTheme
    );
    return initialTheme;
  });

  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() =>
    resolveTheme(theme)
  );

  // Listen for system theme changes while the theme follows the device
  useEffect(() => {
    if (theme !== 'system' && theme !== 'apple') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      const newResolvedTheme = e.matches ? 'dark' : 'light';
      info(
        loggingLevel,
        'ThemeProvider: System theme changed to:',
        newResolvedTheme
      );
      setResolvedTheme(newResolvedTheme);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme, loggingLevel]);

  // Apply theme to DOM
  useEffect(() => {
    info(
      loggingLevel,
      'ThemeProvider: Theme changed, updating localStorage and DOM.',
      theme,
      'resolved:',
      resolvedTheme
    );
    localStorage.setItem('theme', theme);

    // Apply dark class for dark-based themes
    if (resolvedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    document.documentElement.classList.toggle('apple', isAppleTheme(theme));

    // WHOOP theme: inject/remove CSS variables
    if (theme === 'whoop') {
      applyWhoopCSS();
    } else if (previousTheme.current === 'whoop') {
      removeWhoopCSS();
    }

    previousTheme.current = theme;
  }, [theme, resolvedTheme, loggingLevel]);

  const setTheme = (newTheme: ThemeSetting) => {
    info(loggingLevel, 'ThemeProvider: Setting theme to:', newTheme);
    setThemeState(newTheme);
    setResolvedTheme(resolveTheme(newTheme));
  };

  const toggleTheme = () => {
    setThemeState((prev) => {
      const newTheme =
        prev === 'light'
          ? 'dark'
          : prev === 'dark'
            ? 'whoop'
            : prev === 'whoop'
              ? 'system'
              : prev === 'system'
                ? 'apple'
                : 'light';
      info(loggingLevel, 'ThemeProvider: Toggling theme to:', newTheme);
      setResolvedTheme(resolveTheme(newTheme));
      return newTheme;
    });
  };

  return (
    <ThemeContext.Provider
      value={{ theme, resolvedTheme, setTheme, toggleTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
};
