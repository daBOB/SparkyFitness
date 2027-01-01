import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import CheckIn from '@/pages/CheckIn/CheckIn';

jest.mock('react-i18next', () =>
  jest.requireActual('@/tests/mocks/reactI18next')
);
let mockApple = true;
jest.mock('@/contexts/ThemeContext', () => ({
  useIsAppleTheme: () => mockApple,
}));
jest.mock('@/hooks/Settings/useWebFeatures', () => ({
  useWebFeatures: () => ({ isShown: (key: string) => key !== 'oralCare' }),
}));
jest.mock('@/contexts/ActiveUserContext', () => ({
  useActiveUser: () => ({ activeUserId: 'user-1' }),
}));
jest.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));
jest.mock('@/contexts/PreferencesContext', () => ({
  usePreferences: () => ({ weightUnit: 'kg', timezone: 'UTC' }),
}));
jest.mock('@/hooks/CheckIn/useCheckInLogic', () => ({
  useCheckInLogic: () => ({
    recentMeasurements: [],
    selectedDate: '2026-11-01',
    setSelectedDate: () => {},
    moodCheckins: [],
    weight: '',
    bodyFatPercentage: '',
    steps: '',
  }),
}));
jest.mock('@/hooks/CheckIn/useCheckInPhotos', () => ({
  useCheckInPhotoDates: () => [],
}));
jest.mock('@/hooks/Fasting/useFasting', () => ({
  useUpdateFastMutation: () => ({ mutateAsync: jest.fn() }),
  useAddManualFastMutation: () => ({ mutateAsync: jest.fn() }),
}));
jest.mock('@/hooks/CheckIn/useSleep', () => ({
  useSleepEntriesQuery: () => ({ data: [], isLoading: false }),
}));
jest.mock('@/components/DayNavigator', () => ({
  __esModule: true,
  default: () => <p>Day picker</p>,
}));
jest.mock('@/pages/CheckIn/CheckInForm', () => ({
  CheckInForm: () => <p>Original measurements</p>,
}));
jest.mock('@/pages/CheckIn/RecentActivity', () => ({
  RecentActivity: () => null,
}));
jest.mock('@/pages/CheckIn/CheckInTopRow', () => ({
  CheckInTopRow: () => <p>Original mood</p>,
}));
jest.mock('@/pages/CheckIn/CheckInPhotos', () => ({
  CheckInPhotos: () => null,
}));
jest.mock('@/pages/CheckIn/SleepEntrySection', () => ({
  __esModule: true,
  default: () => <p>Original sleep</p>,
}));

const open = (address = '/checkin') =>
  render(
    <MemoryRouter initialEntries={[address]}>
      <CheckIn />
    </MemoryRouter>
  );
const button = (name: string) => screen.queryByRole('button', { name });

describe('CheckIn with the apple look', () => {
  beforeEach(() => {
    mockApple = true;
  });

  it('opens on the overview, without turned-off features', () => {
    open();
    expect(button('Good')).toBeInTheDocument();
    expect(screen.getByText('Day picker')).toBeInTheDocument();
    expect(button('Blood pressure')).toBeInTheDocument();
    expect(button('Oral care')).toBeNull();
    expect(screen.queryByText('Original measurements')).toBeNull();
  });

  it('opens an original section and leads back', () => {
    open('/checkin?tab=sleep&date=2026-11-01');
    expect(screen.getByText('Original sleep')).toBeInTheDocument();
    expect(button('Blood pressure')).toBeNull();
    fireEvent.click(button('Sleep & mood') as HTMLElement);
    expect(button('Good')).toBeInTheDocument();
    fireEvent.click(button('All measurements') as HTMLElement);
    expect(screen.getByText('Original measurements')).toBeInTheDocument();
  });

  it('opens on measurements in other themes', () => {
    mockApple = false;
    open();
    expect(screen.getByText('Original measurements')).toBeInTheDocument();
    expect(button('Measurements')).toBeInTheDocument();
    expect(button('Good')).toBeNull();
  });
});
