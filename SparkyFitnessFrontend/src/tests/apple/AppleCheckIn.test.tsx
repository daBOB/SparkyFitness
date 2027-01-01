import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import type { ComponentProps } from 'react';
import { Timer } from 'lucide-react';
import { AppleCheckIn } from '@/apple/checkin/AppleCheckIn';

jest.mock('react-i18next', () =>
  jest.requireActual('@/tests/mocks/reactI18next')
);
const mockPreferences = {
  timezone: 'UTC',
  timeFormat: 'HH:mm',
  weightUnit: 'kg',
};
jest.mock('@/contexts/PreferencesContext', () => ({
  usePreferences: () => mockPreferences,
}));
let mockSleep: unknown[] = [];
let mockLoading = false;
jest.mock('@/hooks/CheckIn/useSleep', () => ({
  useSleepEntriesQuery: () => ({ data: mockSleep, isLoading: mockLoading }),
}));
jest.mock('@/apple/checkin/MoodButtons', () => ({
  MoodButtons: () => <p>Mood buttons</p>,
}));

const night = {
  id: 'n',
  bedtime: '2026-12-29T23:10:00.000Z',
  wake_time: '2026-12-30T06:42:00.000Z',
  duration_in_seconds: 27120,
  time_asleep_in_seconds: null,
  deep_sleep_seconds: 0,
  light_sleep_seconds: 0,
  rem_sleep_seconds: 0,
  awake_sleep_seconds: 0,
};
const tab = (id: string) => ({ id, label: `Tab ${id}`, icon: Timer });
const onOpen = jest.fn();

const show = (over: Partial<ComponentProps<typeof AppleCheckIn>> = {}) =>
  render(
    <AppleCheckIn
      selectedDate="2026-12-30"
      tabs={['measurements', 'fasting', 'sleep', 'photos', 'brand-new'].map(
        tab
      )}
      weight=""
      bodyFat=""
      steps=""
      moodCheckins={[]}
      onCreateCheckin={jest.fn()}
      onUpdateCheckin={jest.fn()}
      onOpen={onOpen}
      {...over}
    />
  );

describe('AppleCheckIn', () => {
  beforeEach(() => {
    onOpen.mockClear();
    mockSleep = [];
    mockLoading = false;
    mockPreferences.weightUnit = 'kg';
  });

  it('offers to add what is missing', () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Add sleep' }));
    expect(onOpen).toHaveBeenLastCalledWith('sleep');
    fireEvent.click(screen.getByRole('button', { name: 'Weight Add' }));
    expect(onOpen).toHaveBeenLastCalledWith('measurements');
    expect(screen.queryByText(/NaN/)).toBeNull();
  });

  it('does not claim there is no sleep while it is loading', () => {
    mockLoading = true;
    show();
    expect(screen.queryByText('Add sleep')).toBeNull();
  });

  it('shows a night without stages by duration and times only', () => {
    mockSleep = [night];
    show();
    expect(screen.getByText('7 h 32 min')).toBeInTheDocument();
    expect(screen.getByText('23:10 to 06:42')).toBeInTheDocument();
    expect(screen.queryByText(/Deep/)).toBeNull();
  });

  it('shows measured stages and the time asleep', () => {
    mockSleep = [
      {
        ...night,
        time_asleep_in_seconds: 25200,
        deep_sleep_seconds: 5400,
        light_sleep_seconds: 14400,
        rem_sleep_seconds: 5400,
        awake_sleep_seconds: 1920,
      },
    ];
    show();
    expect(screen.getByText('7 h 0 min')).toBeInTheDocument();
    expect(screen.getByText('Deep 1 h 30 min')).toBeInTheDocument();
    expect(screen.getByText('Awake 0 h 32 min')).toBeInTheDocument();
  });

  it('keeps the night in front of a nap and says there are two', () => {
    mockSleep = [{ ...night, id: 'nap', duration_in_seconds: 1800 }, night];
    show();
    expect(screen.getByText('7 h 32 min')).toBeInTheDocument();
    expect(screen.getByText('2 entries')).toBeInTheDocument();
  });

  it('shows body values in the chosen unit', () => {
    mockPreferences.weightUnit = 'lbs';
    show({ weight: '80', bodyFat: '17.6', steps: '8200' });
    expect(screen.getByText('176.4 lbs')).toBeInTheDocument();
    expect(screen.getByText('17.6 %')).toBeInTheDocument();
    expect(screen.getByText('8200')).toBeInTheDocument();
  });

  it('leads to every original section', () => {
    show();
    for (const id of ['fasting', 'photos', 'brand-new']) {
      fireEvent.click(screen.getByRole('button', { name: `Tab ${id}` }));
      expect(onOpen).toHaveBeenLastCalledWith(id);
    }
    fireEvent.click(screen.getByRole('button', { name: 'Add a note or tags' }));
    expect(onOpen).toHaveBeenLastCalledWith('fasting');
    fireEvent.click(screen.getByRole('button', { name: 'All measurements' }));
    expect(onOpen).toHaveBeenLastCalledWith('measurements');
  });
});
