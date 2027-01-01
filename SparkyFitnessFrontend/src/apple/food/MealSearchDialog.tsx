import { useTranslation } from 'react-i18next';
import EnhancedFoodSearch from '@/components/FoodSearch/FoodSearch';
import { FOOD_SEARCH_DIALOG_CONTENT_CLASS } from '@/components/FoodSearch/foodSearchDialogLayout';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { usePreferences } from '@/contexts/PreferencesContext';
import type { Food } from '@/types/food';
import type { Meal } from '@/types/meal';

interface MealSearchDialogProps {
  mealName: string;
  mealType: string;
  selectedDate: string;
  onFoodSelect: (item: Food | Meal, mealType: string) => void;
  onClose: () => void;
}

export const MealSearchDialog = ({
  mealName,
  mealType,
  selectedDate,
  onFoodSelect,
  onClose,
}: MealSearchDialogProps) => {
  const { t } = useTranslation();
  const { getDateRelationToToday } = usePreferences();
  const relation = getDateRelationToToday(selectedDate);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={FOOD_SEARCH_DIALOG_CONTENT_CLASS}>
        <DialogHeader>
          <DialogTitle>
            {t('mealCard.addFoodToMeal', {
              mealName,
              defaultValue: 'Add Food to {{mealName}}',
            })}
          </DialogTitle>
          <DialogDescription className="text-destructive">
            {relation === 'past' &&
              t(
                'foodDiary.pastDateWarning',
                'Warning: You are adding food entries for a past date.'
              )}
            {relation === 'future' &&
              t(
                'foodDiary.futureDateWarning',
                'Warning: You are adding food entries for a future date.'
              )}
          </DialogDescription>
        </DialogHeader>
        <EnhancedFoodSearch
          mealType={mealType}
          onFoodSelect={(item) => onFoodSelect(item as Food | Meal, mealType)}
        />
      </DialogContent>
    </Dialog>
  );
};
