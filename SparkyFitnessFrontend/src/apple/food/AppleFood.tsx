import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import DailyCompletenessBar from '@/pages/Diary/DailyCompletenessBar';
import type { DiaryWidget } from '@/pages/Diary/DiaryWidgetGrid';
import type { Food, FoodEntry } from '@/types/food';
import type { ExpandedGoals } from '@/types/goals';
import type { FoodEntryMeal, Meal } from '@/types/meal';
import { isMealWidgetKey, mealWidgetKey } from '@/utils/dashboardLayout';
import { ListGroup, ListRow } from '../ListRow';
import { EnergyCard } from './EnergyCard';
import type { HeadlineBalance } from './energyHeadline';
import { MacroCard, type MacroTotals } from './MacroCard';
import { MealSection, type AppleMeal } from './MealSection';
import { WaterRow } from './WaterRow';

interface AppleFoodProps {
  /** The diary's original cards; each stays reachable from here. */
  widgets: DiaryWidget[];
  selectedDate: string;
  calorieBalance?: HeadlineBalance;
  dayTotals: MacroTotals;
  goals: ExpandedGoals;
  meals: AppleMeal[];
  onFoodSelect: (item: Food | Meal, mealType: string) => void;
  onEditEntry: (entry: FoodEntry | FoodEntryMeal) => void;
  /** Name of the meal another page asked to add food to. */
  openSearchFor: string | null;
  onSearchClose: () => void;
}

export const AppleFood = ({
  widgets,
  selectedDate,
  calorieBalance,
  dayTotals,
  goals,
  meals,
  onFoodSelect,
  onEditEntry,
  openSearchFor,
  onSearchClose,
}: AppleFoodProps) => {
  const { t } = useTranslation();
  const [openKeys, setOpenKeys] = useState<string[]>([]);
  const original = (key: string) => widgets.find((w) => w.key === key)?.render;
  const details = widgets.filter(
    (w) => w.key !== 'water' && !isMealWidgetKey(w.key)
  );
  const toggle = (key: string) =>
    setOpenKeys((keys) =>
      keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key]
    );

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        {calorieBalance ? (
          <EnergyCard balance={calorieBalance} />
        ) : (
          original('energy')?.()
        )}
        <MacroCard totals={dayTotals} goals={goals} />
      </div>

      <WaterRow
        selectedDate={selectedDate}
        renderOriginal={original('water')}
      />

      {meals.map((meal) => (
        <MealSection
          key={meal.typeId}
          meal={meal}
          selectedDate={selectedDate}
          onFoodSelect={onFoodSelect}
          onEditEntry={onEditEntry}
          searchRequested={
            openSearchFor?.toLowerCase() === meal.type.toLowerCase()
          }
          onSearchClose={onSearchClose}
          renderOriginal={original(mealWidgetKey(meal.typeId))}
        />
      ))}

      <ListGroup title={t('appleLook.food.details', 'Details')}>
        {details.map(({ key, title, icon, render }) => (
          <div key={key}>
            <ListRow
              label={title}
              icon={icon}
              expanded={openKeys.includes(key)}
              onClick={() => toggle(key)}
            />
            {openKeys.includes(key) && <div className="p-2">{render()}</div>}
          </div>
        ))}
      </ListGroup>
      <DailyCompletenessBar date={selectedDate} />
    </div>
  );
};
