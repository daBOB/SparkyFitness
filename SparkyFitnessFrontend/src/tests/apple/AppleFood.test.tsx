import type { ComponentProps } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Flame } from 'lucide-react';
import { AppleFood } from '@/apple/food/AppleFood';

jest.mock('react-i18next', () =>
  jest.requireActual('@/tests/mocks/reactI18next')
);
const mockPreferences = {
  energyUnit: 'kcal',
  convertEnergy: (value: number, _from: string, to: string) =>
    to === 'kJ' ? value * 4.184 : value,
  showNetCarbs: false,
  water_display_unit: 'ml',
  getDateRelationToToday: () => 'past',
};
jest.mock('@/contexts/PreferencesContext', () => ({
  usePreferences: () => mockPreferences,
}));
jest.mock('@/hooks/Settings/useFoodLoggingPreferences', () => ({
  useFoodLoggingPreferences: () => ({ carbDisplayBasis: 'total' }),
}));
jest.mock('@/hooks/Settings/useNutrientGoalPreferences', () => ({
  useNutrientGoalPreferences: () => ({ data: {} }),
}));
jest.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));
jest.mock('@/contexts/ActiveUserContext', () => ({
  useActiveUser: () => ({ activeUserId: 'user-2' }),
}));
let mockContainer: Record<string, unknown> | null = null;
jest.mock('@/contexts/WaterContainerContext', () => ({
  useWaterContainer: () => ({ activeContainer: mockContainer }),
}));
const mockAddWater = jest.fn();
let mockPending = false;
jest.mock('@/hooks/Diary/useWaterIntake', () => ({
  useWaterGoalQuery: () => ({ data: 2500 }),
  useWaterIntakeQuery: () => ({ data: 1750 }),
  useUpdateWaterIntakeMutation: () => ({
    mutate: mockAddWater,
    isPending: mockPending,
  }),
}));
jest.mock('@/pages/Diary/DailyCompletenessBar', () => ({
  __esModule: true,
  default: () => <p>Completeness</p>,
}));
jest.mock('@/components/FoodSearch/FoodSearch', () => ({
  __esModule: true,
  default: ({
    onFoodSelect,
  }: {
    onFoodSelect: (item: unknown, type: string) => void;
  }) => (
    <button onClick={() => onFoodSelect({ id: 'apple' }, 'food')}>
      Pick food
    </button>
  ),
}));

const rice = {
  id: 'e1',
  food_name: 'Rice',
  quantity: 450,
  unit: 'g',
  serving_size: 100,
  calories: 100,
  protein: 2,
  carbs: 22,
  fat: 0,
};

const widget = (key: string) => ({
  key,
  title: `Title ${key}`,
  icon: Flame,
  render: () => <p>Original {key}</p>,
});

const props = (over = {}) =>
  ({
    widgets: [
      'energy',
      'nutrition',
      'water',
      'meal:m1',
      'meal:m2',
      'exercise',
      'brand-new',
    ].map(widget),
    selectedDate: '2026-12-30',
    calorieBalance: {
      goal: 2200,
      eaten: 1315,
      burned: 874,
      remaining: 1759,
      progress: 42,
    },
    dayTotals: {
      calories: 1315,
      protein: 98,
      carbs: 150,
      fat: 40,
      dietary_fiber: 30,
    },
    goals: {
      calories: 2200,
      protein: 150,
      carbs: 250,
      fat: 0,
      dietary_fiber: 20,
    },
    meals: [
      { typeId: 'm1', type: 'lunch', name: 'Lunch', entries: [rice] },
      { typeId: 'm2', type: 'dinner', name: 'Dinner', entries: [] },
    ],
    onFoodSelect: jest.fn(),
    onEditEntry: jest.fn(),
    openSearchFor: null,
    onSearchClose: jest.fn(),
    ...over,
  }) as unknown as ComponentProps<typeof AppleFood>;

const meal = (name: string) =>
  within(screen.getByRole('region', { name }) as HTMLElement);

describe('AppleFood', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(mockPreferences, {
      energyUnit: 'kcal',
      showNetCarbs: false,
      water_display_unit: 'ml',
    });
    mockContainer = null;
    mockPending = false;
  });

  it('shows energy, macros and water of the day', () => {
    render(<AppleFood {...props()} />);
    expect(screen.getByText('1759')).toBeInTheDocument();
    expect(screen.getByText('3074 kcal')).toBeInTheDocument();
    expect(screen.getByText('98 of 150 g')).toBeInTheDocument();
    expect(screen.getByText('40 g')).toBeInTheDocument(); // no goal set
    expect(screen.getByText('1750 of 2500 ml')).toBeInTheDocument();
  });

  it('follows the chosen units and net carbs', () => {
    Object.assign(mockPreferences, {
      energyUnit: 'kJ',
      showNetCarbs: true,
      water_display_unit: 'oz',
    });
    render(<AppleFood {...props()} />);
    expect(screen.getByText('5502 kJ')).toBeInTheDocument();
    expect(screen.getByText('120 of 230 g')).toBeInTheDocument();
    expect(screen.getByText('59.2 of 84.5 oz')).toBeInTheDocument();
  });

  it('shows the decimals the nutrition card shows', () => {
    const dayTotals = { ...props().dayTotals, protein: 98.44, fat: 39.96 };
    render(<AppleFood {...props({ dayTotals })} />);
    expect(screen.getByText('98.4 of 150 g')).toBeInTheDocument();
    expect(screen.getByText('40 g')).toBeInTheDocument();
  });

  it('offers what a press adds for a drink that counts only in part', () => {
    mockContainer = {
      id: 1,
      volume: 250,
      unit: 'ml',
      servings_per_container: 1,
      hydration_factor: 0.8,
    };
    render(<AppleFood {...props()} />);
    expect(
      screen.getByRole('button', { name: 'Add 200 ml of water' })
    ).toBeInTheDocument();
  });

  it('shows the original energy card when the summary is missing', () => {
    render(<AppleFood {...props({ calorieBalance: undefined })} />);
    expect(screen.getByText('Original energy')).toBeInTheDocument();
  });

  it('opens a logged food for editing', () => {
    const p = props();
    render(<AppleFood {...p} />);
    fireEvent.click(meal('Lunch').getByRole('button', { name: /Rice/ }));
    expect(p.onEditEntry).toHaveBeenCalledWith(rice);
  });

  it('adds food to the chosen meal, also when it is still empty', () => {
    const p = props();
    render(<AppleFood {...p} />);
    fireEvent.click(
      meal('Dinner').getByRole('button', { name: 'Nothing yet. Add food' })
    );
    expect(screen.getByText(/for a past date/)).toBeInTheDocument();
    fireEvent.click(screen.getByText('Pick food'));
    expect(p.onFoodSelect).toHaveBeenCalledWith({ id: 'apple' }, 'dinner');
  });

  it('opens the search another page asked for and reports closing it', () => {
    const p = props({ openSearchFor: 'Lunch' });
    render(<AppleFood {...p} />);
    fireEvent.click(screen.getByText('Pick food'));
    expect(p.onFoodSelect).toHaveBeenCalledWith({ id: 'apple' }, 'lunch');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(p.onSearchClose).toHaveBeenCalled();
  });

  it('logs one drink of the active container for the person shown', () => {
    mockContainer = {
      id: 7,
      volume: 2000,
      unit: 'ml',
      servings_per_container: 8,
    };
    render(<AppleFood {...props()} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Add 250 ml of water' })
    );
    expect(mockAddWater).toHaveBeenCalledTimes(1);
    expect(mockAddWater).toHaveBeenCalledWith({
      user_id: 'user-2',
      entry_date: '2026-12-30',
      change_drinks: 1,
      container_id: 7,
    });
  });

  it('blocks a second drink while the first is saving', () => {
    mockPending = true;
    render(<AppleFood {...props()} />);
    expect(
      screen.getByRole('button', { name: 'Add 250 ml of water' })
    ).toBeDisabled();
  });

  it('keeps every original card reachable', () => {
    render(<AppleFood {...props()} />);
    expect(screen.queryByText(/^Original/)).toBeNull();
    for (const key of ['energy', 'nutrition', 'exercise', 'brand-new']) {
      fireEvent.click(screen.getByRole('button', { name: `Title ${key}` }));
      expect(screen.getByText(`Original ${key}`)).toBeInTheDocument();
    }
    fireEvent.click(screen.getByRole('button', { name: /^Water/ }));
    expect(screen.getByText('Original water')).toBeInTheDocument();
    for (const [name, key] of [
      ['Lunch', 'meal:m1'],
      ['Dinner', 'meal:m2'],
    ] as const) {
      fireEvent.click(
        meal(name).getByRole('button', { name: `More for ${name}` })
      );
      expect(screen.getByText(`Original ${key}`)).toBeInTheDocument();
    }
    expect(screen.getByText('Completeness')).toBeInTheDocument();
  });
});
