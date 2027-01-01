import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import Medications from '@/pages/Medications/Medications';
import { setWebFeatureChoices } from '@/tests/mocks/webFeatures';

jest.mock('react-i18next', () =>
  jest.requireActual('@/tests/mocks/reactI18next')
);
let mockApple = true;
jest.mock('@/contexts/ThemeContext', () => ({
  useIsAppleTheme: () => mockApple,
}));
jest.mock(
  '@/hooks/Settings/useFeatureChoices',
  () => jest.requireActual('@/tests/mocks/webFeatures').featureChoicesModule
);
jest.mock(
  '@/hooks/useCycle',
  () => jest.requireActual('@/tests/mocks/webFeatures').cycleModule
);
jest.mock('@/contexts/ActiveUserContext', () => ({
  useActiveUser: () => ({
    activeUserId: 'user-1',
    hasPermission: () => true,
  }),
}));
jest.mock('@/contexts/PreferencesContext', () => ({
  usePreferences: () => ({
    timezone: 'UTC',
    timeFormat: 'HH:mm',
    formatTime: () => '08:00',
  }),
}));

const med = (id: string, over = {}) => ({
  id,
  name: `Med ${id}`,
  display_name: null,
  type_id: 'pill',
  dose_amount: 1,
  dose_unit: 'tablet',
  is_active: true,
  is_glp1: false,
  is_supplement: false,
  nutrients: {},
  created_at: '2026-01-01T00:00:00.000Z',
  schedules: [
    {
      id: `s-${id}`,
      schedule_type_id: 'daily',
      time_of_day: '08:00',
      start_date: '2026-01-01',
      is_active: true,
    },
  ],
  ...over,
});
let mockMeds: unknown[] = [];
let mockEntries: unknown[] = [];
let mockMedsQuery = {};
let mockEntriesQuery = {};
const mockRefetch = jest.fn();
const mockCreate = jest.fn();
const mockDelete = jest.fn();
const mockInject = jest.fn();
const mockMutation = (mutate: jest.Mock) => ({ mutate, isPending: false });
jest.mock('@/hooks/useMedications', () => ({
  useMedications: () => ({
    data: mockMeds,
    isLoading: false,
    refetch: mockRefetch,
    ...mockMedsQuery,
  }),
  useMedicationEntries: () => ({
    data: mockEntries,
    isLoading: false,
    refetch: mockRefetch,
    ...mockEntriesQuery,
  }),
  useDeleteMedicationMutation: () => mockMutation(jest.fn()),
  useCreateMedicationEntryMutation: () => mockMutation(mockCreate),
  useUpdateMedicationEntryMutation: () => mockMutation(jest.fn()),
  useDeleteMedicationEntryMutation: () => mockMutation(mockDelete),
  useLogGlpInjectionEntryMutation: () => mockMutation(mockInject),
  useUpdateInjectionEntryMutation: () => mockMutation(jest.fn()),
  useDeleteInjectionEntryMutation: () => mockMutation(jest.fn()),
}));
jest.mock('@/hooks/useSymptoms', () => ({
  useSymptomEntries: () => ({ data: [], isLoading: false }),
}));
jest.mock('@/components/DayNavigator', () => ({
  __esModule: true,
  default: () => <p>Day picker</p>,
}));
jest.mock('@/pages/Medications/Glp1Coach', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('@/pages/Medications/GlpDailyCheckIn', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('@/pages/Medications/MedicationLogCalendar', () => ({
  __esModule: true,
  default: () => <p>Original log</p>,
}));
jest.mock('@/pages/Medications/Glp1QuickLogDialog', () => ({
  __esModule: true,
  default: ({ onConfirm }: { onConfirm: (site: string) => void }) => (
    <button onClick={() => onConfirm('abdomen_left')}>Choose site</button>
  ),
}));
jest.mock('@/pages/Medications/AddMedicationDialog', () => ({
  __esModule: true,
  default: ({
    trigger,
    defaultIsSupplement = false,
  }: {
    trigger: ReactNode;
    defaultIsSupplement?: boolean;
  }) => <div data-testid={`add-${defaultIsSupplement}`}>{trigger}</div>,
  MedTypeIcon: () => null,
}));
jest.mock('@/pages/Medications/ScheduleManager', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('@/pages/Medications/MedicationDisclaimer', () => ({
  __esModule: true,
  default: () => <p>Disclaimer</p>,
}));
jest.mock('@/pages/Symptoms/SymptomsHub', () => ({
  __esModule: true,
  default: () => <p>Symptoms hub</p>,
}));

const show = () =>
  render(
    <MemoryRouter initialEntries={['/medications?date=2026-12-30']}>
      <Medications />
    </MemoryRouter>
  );
const button = (name: string | RegExp) =>
  screen.queryByRole('button', { name });
const press = (name: string | RegExp) =>
  act(async () => {
    fireEvent.click(button(name) as HTMLElement);
  });

describe('Medications with the apple look', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    mockApple = true;
    setWebFeatureChoices({});
    mockMeds = [med('a'), med('b')];
    mockEntries = [];
    mockMedsQuery = {};
    mockEntriesQuery = {};
  });

  it('takes a dose through the original save', async () => {
    show();
    expect(screen.getByText('0 of 2 done')).toBeInTheDocument();
    await press(/Med a/);
    expect(mockCreate).toHaveBeenCalledTimes(1);
    expect(mockCreate.mock.calls[0][0]).toMatchObject({
      medication_id: 'a',
      schedule_id: 's-a',
      status: 'taken',
      entry_date: '2026-12-30',
    });
  });

  it.each([
    ['the logged doses failed', {}, { data: undefined, isError: true }],
    ['the medications failed', { data: undefined, isError: true }, {}],
    ['there is no connection', {}, { data: undefined, isPaused: true }],
  ])('shows no dose as open when %s', async (_name, medsQuery, entries) => {
    mockMedsQuery = medsQuery;
    mockEntriesQuery = entries;
    show();
    expect(screen.getByText('Could not load your doses.')).toBeInTheDocument();
    expect(button(/Med a/)).toBeNull();
    expect(screen.queryByText(/done|Nothing due|Disclaimer/)).toBeNull();
    await press('Try again');
    expect(mockRefetch).toHaveBeenCalled();
  });

  it('locks the doses until the saved one is in the list', () => {
    mockEntriesQuery = { isFetching: true };
    show();
    expect(button(/Med a/)).toBeDisabled();
  });

  it('undoes a dose through the original delete', async () => {
    mockEntries = [
      {
        id: 'e1',
        medication_id: 'a',
        schedule_id: 's-a',
        status: 'taken',
        taken_at: '2026-12-30T08:00:00.000Z',
        entry_date: '2026-12-30',
        notes: null,
      },
    ];
    show();
    expect(screen.getByText('1 of 2 done')).toBeInTheDocument();
    await press(/Med a/);
    expect(mockDelete).toHaveBeenCalledWith('e1');
  });

  it('still asks for the injection site before saving', async () => {
    mockMeds = [med('a', { is_glp1: true, type_id: 'injection' })];
    show();
    await press(/Med a/);
    expect(mockInject).not.toHaveBeenCalled();
    expect(mockCreate).not.toHaveBeenCalled();
    await press('Choose site');
    expect(mockInject).toHaveBeenCalledTimes(1);
  });

  it('shows a due medication whatever filter was saved', () => {
    localStorage.setItem('medications.subtypeFilter', 'supplements');
    show();
    expect(button(/Med a/)).toBeInTheDocument();
  });

  it('keeps the disclaimer for a first visit', () => {
    mockMeds = [];
    show();
    expect(screen.getByText('Disclaimer')).toBeInTheDocument();
  });

  it('opens the original views and leads back', async () => {
    show();
    expect(screen.queryByText('Original log')).toBeNull();
    await press(/^History/);
    expect(screen.getByText('Original log')).toBeInTheDocument();
    await press('Medication');
    await press('Medicine cabinet');
    expect(screen.getByText('Total meds')).toBeInTheDocument();
    await press('Medication');
    await press('Symptoms');
    expect(screen.getByText('Symptoms hub')).toBeInTheDocument();
    await press('Medication');
    expect(button(/Med a/)).toBeInTheDocument();
  });

  it('hides Symptoms when it is turned off', () => {
    setWebFeatureChoices({ symptoms: false });
    show();
    expect(button('Symptoms')).toBeNull();
  });

  it('adds medication and supplements with the original dialog', () => {
    show();
    expect(screen.getByTestId('add-false')).toHaveTextContent('Add medication');
    expect(screen.getByTestId('add-true')).toHaveTextContent('Add supplement');
  });

  it('leaves the page alone in other themes', () => {
    mockApple = false;
    show();
    expect(screen.getByText('Original log')).toBeInTheDocument();
    expect(button('Cabinet')).toBeInTheDocument();
    expect(button('Medicine cabinet')).toBeNull();
  });
});
