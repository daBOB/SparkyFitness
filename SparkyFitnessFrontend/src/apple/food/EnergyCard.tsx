import { useTranslation } from 'react-i18next';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useNutrientGoalPreferences } from '@/hooks/Settings/useNutrientGoalPreferences';
import { EnergyCircle } from '@/pages/Diary/EnergyProgressCircle';
import { getEnergyUnitString } from '@/utils/nutritionCalculations';
import { energyHeadline, type HeadlineBalance } from './energyHeadline';

export const EnergyCard = ({ balance }: { balance: HeadlineBalance }) => {
  const { t } = useTranslation();
  const { energyUnit, convertEnergy } = usePreferences();
  const { data: goalPreferences } = useNutrientGoalPreferences();
  const { left, eaten, burned, goal, progress, band } = energyHeadline(
    balance,
    goalPreferences?.['calories'],
    (kcal) => convertEnergy(kcal, 'kcal', energyUnit)
  );
  const unit = getEnergyUnitString(energyUnit);
  const rows = [
    [t('appleLook.food.eaten', 'Eaten'), eaten],
    [t('appleLook.food.burned', 'Burned'), burned],
    [t('appleLook.food.goal', 'Goal'), goal],
  ] as const;

  return (
    <div className="flex flex-wrap items-center justify-center gap-5 rounded-2xl bg-card p-4 sm:justify-start">
      <EnergyCircle
        remaining={left}
        progress={progress}
        unit={energyUnit}
        targetBand={band}
      />
      <dl className="space-y-1">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="font-semibold">{`${value} ${unit}`}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};
