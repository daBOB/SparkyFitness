import type { ReactNode } from 'react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Ellipsis, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePreferences } from '@/contexts/PreferencesContext';
import type { Food, FoodEntry } from '@/types/food';
import type { FoodEntryMeal, Meal } from '@/types/meal';
import {
  getEnergyUnitString,
  getEntryNutrition,
} from '@/utils/nutritionCalculations';
import { ListGroup, ListRow } from '../ListRow';
import { MealSearchDialog } from './MealSearchDialog';

type Entry = FoodEntry | FoodEntryMeal;

export interface AppleMeal {
  typeId: string;
  type: string;
  name: string;
  entries: Entry[];
}

interface MealSectionProps {
  meal: AppleMeal;
  selectedDate: string;
  onFoodSelect: (item: Food | Meal, mealType: string) => void;
  onEditEntry: (entry: Entry) => void;
  /** Another page asked to add food to this meal. */
  searchRequested: boolean;
  onSearchClose: () => void;
  /** The original meal card, with delete, copy, times and nutrients. */
  renderOriginal?: () => ReactNode;
}

const entryName = (entry: Entry) =>
  (entry as FoodEntryMeal).name ?? (entry as FoodEntry).food_name;

export const MealSection = ({
  meal,
  selectedDate,
  onFoodSelect,
  onEditEntry,
  searchRequested,
  onSearchClose,
  renderOriginal,
}: MealSectionProps) => {
  const { t } = useTranslation();
  const { energyUnit, convertEnergy } = usePreferences();
  const titleId = useId();
  const [searching, setSearching] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const energy = (entry: Entry) => {
    const kcal = getEntryNutrition(entry).calories;
    return `${Math.round(convertEnergy(kcal, 'kcal', energyUnit))} ${getEnergyUnitString(energyUnit)}`;
  };

  return (
    <ListGroup
      titleId={titleId}
      title={meal.name}
      action={
        <div className="flex items-center">
          <Button
            variant="ghost"
            className="h-11 text-primary"
            onClick={() => setSearching(true)}
          >
            <Plus aria-hidden="true" />
            {t('appleLook.food.addFood', 'Add food')}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-11 w-11 text-primary"
            aria-expanded={expanded}
            aria-label={t('appleLook.food.moreFor', {
              meal: meal.name,
              defaultValue: 'More for {{meal}}',
            })}
            onClick={() => setExpanded(!expanded)}
          >
            <Ellipsis aria-hidden="true" />
          </Button>
        </div>
      }
    >
      {expanded
        ? renderOriginal?.()
        : meal.entries.map((entry) => (
            <ListRow
              key={entry.id}
              label={entryName(entry)}
              detail={[entry.quantity, entry.unit]
                .filter((part) => part != null)
                .join(' ')}
              value={energy(entry)}
              onClick={() => onEditEntry(entry)}
            />
          ))}
      {!expanded && meal.entries.length === 0 && (
        <ListRow
          className="text-primary"
          label={t('appleLook.food.nothingYet', 'Nothing yet. Add food')}
          onClick={() => setSearching(true)}
        />
      )}
      {/* The expanded original opens a requested search itself. */}
      {(searching || (searchRequested && !expanded)) && (
        <MealSearchDialog
          mealName={meal.name}
          mealType={meal.type}
          selectedDate={selectedDate}
          onFoodSelect={onFoodSelect}
          onClose={() => {
            setSearching(false);
            onSearchClose();
          }}
        />
      )}
    </ListGroup>
  );
};
