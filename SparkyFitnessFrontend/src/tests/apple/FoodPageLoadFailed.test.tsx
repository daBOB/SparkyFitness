import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import Diary from '@/pages/Diary/Diary';

jest.mock('react-i18next', () =>
  jest.requireActual('@/tests/mocks/reactI18next')
);
let mockApple = true;
const mockRefetch = jest.fn();
const mockQueries: Record<string, object> = {};
const mockQuery = (name: string, data: unknown) => ({
  data,
  isError: false,
  isPaused: false,
  refetch: () => mockRefetch(name),
  ...mockQueries[name],
});
jest.mock('@/contexts/ThemeContext', () => ({
  useIsAppleTheme: () => mockApple,
}));
jest.mock('@/contexts/ActiveUserContext', () => ({
  useActiveUser: () => ({ activeUserId: 'u', isActingOnBehalf: false }),
}));
jest.mock('@/contexts/PreferencesContext', () => ({
  usePreferences: () => ({
    timezone: 'UTC',
    loggingLevel: 'SILENT',
    energyUnit: 'kcal',
    convertEnergy: (value: number) => value,
  }),
}));
jest.mock('@/hooks/Settings/useNutrientGoalPreferences', () => ({
  useNutrientGoalPreferences: () => ({ data: {} }),
}));
jest.mock('@/hooks/Settings/useWebFeatures', () => ({
  useWebFeatures: () => ({ isShown: () => true }),
}));
jest.mock('@/hooks/CheckIn/useRoutines', () => ({
  useRoutinesForDay: () => ({ data: { routines: [] } }),
}));
jest.mock('@/hooks/Diary/useCopyTime', () => ({
  useCopyTime: () => ({ enabled: false }),
}));
jest.mock('@/hooks/Diary/useDailyProgress', () => ({
  useDailySummary: () => ({ data: undefined }),
}));
jest.mock('@/hooks/Diary/useFoodEntries', () => ({
  useDiaryGoals: () => mockQuery('goals', { calories: 1800 }),
  useFoodEntries: () => mockQuery('entries', []),
  useFoodEntryMeals: () => mockQuery('meals', []),
  useCreateFoodEntryMutation: () => ({ mutateAsync: jest.fn() }),
  useDeleteFoodEntryMutation: () => ({ mutateAsync: jest.fn() }),
  useCopyFoodEntriesMutation: () => ({ mutate: jest.fn() }),
  useCopySingleFoodEntryMutation: () => ({ mutate: jest.fn() }),
  useDeleteFoodEntryMealMutation: () => ({ mutateAsync: jest.fn() }),
}));
jest.mock('@/hooks/Foods/useCustomNutrients', () => ({
  useCustomNutrients: () => ({ data: [] }),
}));
jest.mock('@/hooks/Diary/useMealTypes', () => ({
  useMealTypes: () => mockQuery('meal types', []),
}));
jest.mock('@/hooks/Challenges/useChallenges', () => ({
  useChallengesAvailable: () => ({ available: false }),
  useChallenges: () => ({ data: undefined }),
}));
jest.mock('@/hooks/useGenericHealth', () => ({
  useDailyHealthMetrics: () => ({ data: [] }),
}));
jest.mock('@/hooks/Reports/useReports', () => ({
  useDailyScores: () => ({ data: undefined }),
}));
jest.mock('@/apple/food/AppleFood', () => ({
  AppleFood: () => <p>Apple food</p>,
}));
jest.mock('@/pages/Diary/DiaryWidgetGrid', () => () => <p>Original food</p>);
jest.mock('@/pages/Diary/DailyCompletenessBar', () => () => null);
jest.mock('@/pages/Reports/YearInReview/YearInReviewCard', () => ({
  YearInReviewCard: () => null,
}));
jest.mock('@/pages/Diary/ExerciseCard', () => () => null);
jest.mock('@/pages/Diary/LogMealDialog', () => () => null);
jest.mock('@/components/DayNavigator', () => () => <p>Day picker</p>);

const show = () =>
  render(
    <MemoryRouter>
      <Diary />
    </MemoryRouter>
  );
const MESSAGE = 'Could not load your food.';

describe('Food page when loading fails', () => {
  beforeEach(() => {
    mockApple = true;
    mockRefetch.mockClear();
    for (const name of Object.keys(mockQueries)) delete mockQueries[name];
  });

  it.each(['entries', 'meals', 'goals', 'meal types'])(
    'says so instead of showing an empty day: %s',
    (name) => {
      mockQueries[name] = { data: undefined, isError: true };
      show();
      expect(screen.getByText(MESSAGE)).toBeInTheDocument();
      expect(screen.queryByText('Apple food')).toBeNull();
      expect(screen.getByText('Day picker')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
      expect(mockRefetch.mock.calls).toEqual([[name]]);
    }
  );

  it('says so without a connection', () => {
    mockQueries['entries'] = { data: undefined, isPaused: true };
    show();
    expect(screen.getByText(MESSAGE)).toBeInTheDocument();
  });

  it('keeps food from before when only the refresh failed', () => {
    mockQueries['entries'] = { isError: true };
    show();
    expect(screen.getByText('Apple food')).toBeInTheDocument();
    expect(screen.queryByText(MESSAGE)).toBeNull();
  });

  it('leaves the original look as it was', () => {
    mockApple = false;
    mockQueries['entries'] = { data: undefined, isError: true };
    show();
    expect(screen.getByText('Original food')).toBeInTheDocument();
    expect(screen.queryByText(MESSAGE)).toBeNull();
  });
});
