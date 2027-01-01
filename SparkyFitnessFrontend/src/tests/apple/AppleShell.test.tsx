import { fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@/contexts/ThemeContext';
import MainLayout from '@/layouts/MainLayout';

jest.mock('react-i18next', () =>
  jest.requireActual('@/tests/mocks/reactI18next')
);
const mockSignOut = jest.fn().mockResolvedValue(undefined);
let mockRole = 'user';
let mockActing = false;
let mockWrite: string[] = [];
jest.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'user-1', role: mockRole },
    signOut: mockSignOut,
  }),
}));
jest.mock('@/contexts/ActiveUserContext', () => ({
  useActiveUser: () => ({
    isActingOnBehalf: mockActing,
    hasPermission: () => false,
    hasWritePermission: (name: string) => mockWrite.includes(name),
    activeUserName: 'Alex',
  }),
}));
jest.mock('@/contexts/PreferencesContext', () => ({
  usePreferences: () => ({
    loggingLevel: 'ERROR',
    getDateRelationToToday: () => 'today',
  }),
}));
jest.mock('@/hooks/Diary/useMealTypes', () => ({
  useMealTypes: () => ({ data: [] }),
}));
jest.mock('@/hooks/useGeneralQueries', () => ({
  useCurrentVersionQuery: () => ({ data: { version: '1.0.0' } }),
  useGitHubStarsQuery: () => ({ data: 5 }),
}));
jest.mock('@/hooks/useCycle', () => ({
  useCycleSettings: () => ({ data: undefined }),
}));
jest.mock('@/hooks/Settings/useHiddenWebTabs', () => ({
  useHiddenWebTabs: () => ({ hidden: new Set(['goals']) }),
}));
jest.mock('@/hooks/Settings/useWebFeatures', () => ({
  useWebFeatures: () => ({
    isEnabled: (key: string) => key === 'medications',
  }),
}));
jest.mock('@/hooks/Challenges/useChallenges', () => ({
  useChallengesAvailable: () => ({ available: false }),
}));
jest.mock('@/pages/Chat/SparkyChat', () => ({
  __esModule: true,
  default: (): null => null,
}));
jest.mock('@/components/ProfileSwitcher', () => ({
  __esModule: true,
  default: (): null => null,
}));
jest.mock('@/components/GlobalSyncButton', () => ({
  __esModule: true,
  default: (): null => null,
}));
jest.mock('@/components/GlobalNotificationIcon', () => ({
  __esModule: true,
  default: (): null => null,
}));

const onAbout = jest.fn();

const renderAt = (path: string, theme = 'apple') => {
  localStorage.setItem('theme.appleDefault', '1');
  localStorage.setItem('theme', theme);
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route
            path="/"
            element={
              <MainLayout
                onShowAboutDialog={onAbout}
                onShowNewReleaseDialog={jest.fn()}
              />
            }
          >
            <Route index element={<p>Diary page</p>} />
            <Route path="more" element={<Navigate to="/" replace />} />
            <Route path="*" element={<p>Other page</p>} />
          </Route>
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>
  );
};

/** The computer and phone menus show the same entries; either will do. */
const menu = () => within(screen.getAllByRole('navigation')[0] as HTMLElement);
const current = () =>
  screen
    .getAllByRole('button')
    .filter((b) => b.getAttribute('aria-current') === 'page')
    .map((b) => b.textContent);

describe('apple navigation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    mockRole = 'user';
    mockActing = false;
    mockWrite = [];
  });

  it('shows the daily pages and marks the current one', () => {
    renderAt('/reports/sleep');
    expect(
      menu()
        .getAllByRole('button')
        .map((b) => b.textContent)
    ).toEqual(['Food', 'Sleep & mood', 'Medication', 'Reports', 'More']);
    expect(new Set(current())).toEqual(new Set(['Reports']));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Reports'
    );
  });

  it.each(['/more', '/foods'])('marks More on %s', (path) => {
    renderAt(path);
    expect(new Set(current())).toEqual(new Set(['More']));
  });

  it('lists the other allowed pages under More, without hidden ones', () => {
    renderAt('/more');
    expect(screen.getByRole('button', { name: 'Foods' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Goals' })).toBeNull();
    expect(screen.queryByText('Diary page')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Foods' }));
    expect(screen.getByText('Other page')).toBeInTheDocument();
  });

  it('offers the invite to admins only', () => {
    const { unmount } = renderAt('/more');
    expect(screen.queryByText('Invite someone by email')).toBeNull();
    unmount();
    mockRole = 'admin';
    renderAt('/more');
    expect(screen.getByText('Invite someone by email')).toBeInTheDocument();
  });

  it('keeps sign out and about reachable', async () => {
    renderAt('/more');
    fireEvent.click(screen.getByRole('button', { name: /About/ }));
    expect(onAbout).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Sign Out' }));
    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Login page')).toBeInTheDocument();
  });

  it('lets a helper without diary access open More, with their pages only', () => {
    mockActing = true;
    mockWrite = ['can_manage_symptoms'];
    renderAt('/more');
    expect(
      menu()
        .getAllByRole('button')
        .map((b) => b.textContent)
    ).toEqual(['More']);
    expect(
      screen.getByRole('button', { name: 'Symptoms' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'nav.settings' })).toBeNull();
  });

  it('says whose data a helper is changing', () => {
    const { unmount } = renderAt('/');
    expect(screen.queryByText('Acting for Alex')).toBeNull();
    unmount();
    mockActing = true;
    renderAt('/more');
    expect(screen.getByText('Acting for Alex')).toBeInTheDocument();
  });

  it('leaves the original menu alone in other themes', () => {
    renderAt('/more', 'light');
    expect(screen.queryByText('Sleep & mood')).toBeNull();
    expect(screen.getByText('Diary page')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Sign Out' })
    ).toBeInTheDocument();
  });
});
