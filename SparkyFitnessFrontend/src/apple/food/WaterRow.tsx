import type { ReactNode } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Droplet, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useActiveUser } from '@/contexts/ActiveUserContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWaterContainer } from '@/contexts/WaterContainerContext';
import {
  useUpdateWaterIntakeMutation,
  useWaterGoalQuery,
  useWaterIntakeQuery,
} from '@/hooks/Diary/useWaterIntake';
import { useAuth } from '@/hooks/useAuth';
import type { WaterContainer } from '@/types/settings';
import { convertMlToSelectedUnit } from '@/utils/nutritionCalculations';
import { describeContainerPress } from '@/utils/waterContainerLabels';
import { ListRow } from '../ListRow';

type WaterUnit = 'ml' | 'oz' | 'liter';
const DECIMALS: Record<WaterUnit, number> = { ml: 0, oz: 1, liter: 2 };
const amountIn = (ml: number, unit: WaterUnit) =>
  parseFloat(convertMlToSelectedUnit(ml, unit).toFixed(DECIMALS[unit]));

/** A linked drink has no volume of its own; its amount lives on the food. */
const hasOwnVolume = (container: WaterContainer) =>
  !container.linked_food_id || container.volume > 0;

/** What one press adds: part of a container, and only what counts as water. */
const pressLabel = (
  container: WaterContainer | null | undefined,
  unit: WaterUnit
) => {
  if (!container) return `${amountIn(250, unit)} ${unit}`;
  if (!hasOwnVolume(container)) return describeContainerPress(container);
  const servings = Math.max(1, container.servings_per_container || 1);
  const credited =
    (container.volume / servings) * Number(container.hydration_factor ?? 1);
  return `${amountIn(credited, unit)} ${unit}`;
};

interface WaterRowProps {
  selectedDate: string;
  /** The original water card, with containers, other amounts and the log. */
  renderOriginal?: () => ReactNode;
}

export const WaterRow = ({ selectedDate, renderOriginal }: WaterRowProps) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { activeUserId } = useActiveUser();
  const { water_display_unit } = usePreferences();
  const { activeContainer } = useWaterContainer();
  const [open, setOpen] = useState(false);
  const userId = activeUserId || user?.id;
  const { data: goalMl = 1920 } = useWaterGoalQuery(selectedDate, userId);
  const { data: waterMl = 0 } = useWaterIntakeQuery(selectedDate, userId);
  const { mutate: addWater, isPending } = useUpdateWaterIntakeMutation();

  const unit: WaterUnit =
    activeContainer && hasOwnVolume(activeContainer)
      ? activeContainer.unit
      : water_display_unit;
  const press = pressLabel(activeContainer, unit);

  return (
    <div>
      <div className="flex items-center overflow-hidden rounded-2xl bg-card pr-2">
        <ListRow
          label={t('appleLook.food.water', 'Water')}
          detail={t('appleLook.food.amountOfGoal', {
            amount: amountIn(waterMl, unit),
            goal: amountIn(goalMl, unit),
            unit,
            defaultValue: '{{amount}} of {{goal}} {{unit}}',
          })}
          icon={Droplet}
          expanded={open}
          onClick={() => setOpen(!open)}
        />
        <Button
          variant="ghost"
          className="h-11 shrink-0 text-primary"
          disabled={isPending || !userId}
          aria-label={t('appleLook.food.addWater', {
            amount: press,
            defaultValue: 'Add {{amount}} of water',
          })}
          onClick={() =>
            userId &&
            addWater({
              user_id: userId,
              entry_date: selectedDate,
              change_drinks: 1,
              container_id: activeContainer?.id ?? null,
            })
          }
        >
          <Plus aria-hidden="true" />
          {press}
        </Button>
      </div>
      {open && <div className="mt-3">{renderOriginal?.()}</div>}
    </div>
  );
};
