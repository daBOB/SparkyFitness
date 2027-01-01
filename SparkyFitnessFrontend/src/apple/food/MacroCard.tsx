import { useTranslation } from 'react-i18next';
import { toDisplayCarbs } from '@workspace/shared';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useFoodLoggingPreferences } from '@/hooks/Settings/useFoodLoggingPreferences';
import type { ExpandedGoals } from '@/types/goals';
import { formatNutrientValue, getNetCarbsValue } from '@/utils/nutrientUtils';

export interface MacroTotals {
  protein: number;
  carbs: number;
  fat: number;
  dietary_fiber: number;
}

interface MacroCardProps {
  totals: MacroTotals;
  goals: ExpandedGoals;
}

export const MacroCard = ({ totals, goals }: MacroCardProps) => {
  const { t } = useTranslation();
  const { showNetCarbs } = usePreferences();
  const { carbDisplayBasis } = useFoodLoggingPreferences();
  const netCarbs = showNetCarbs || carbDisplayBasis === 'excluding_fiber';

  const macros = [
    {
      key: 'protein',
      label: t('nutrition.protein', 'Protein'),
      value: totals.protein,
      goal: goals.protein,
      color: 'bg-(--apple-orange)',
    },
    {
      key: 'carbs',
      label: netCarbs
        ? t('nutrition.netCarbs', 'Net Carbs')
        : t('nutrition.carbs', 'Carbs'),
      value: netCarbs
        ? getNetCarbsValue(totals.carbs, totals.dietary_fiber)
        : totals.carbs,
      goal: netCarbs
        ? toDisplayCarbs(
            goals.carbs,
            goals.dietary_fiber ?? 0,
            'excluding_fiber'
          )
        : goals.carbs,
      color: 'bg-primary',
    },
    {
      key: 'fat',
      label: t('nutrition.fat', 'Fat'),
      value: totals.fat,
      goal: goals.fat,
      color: 'bg-(--apple-purple)',
    },
  ];

  return (
    <div className="flex flex-col justify-center gap-4 rounded-2xl bg-card p-4">
      {macros.map(({ key, label, value, goal, color }) => {
        // As precise as the nutrition card, without trailing zeros.
        const amount = Number(formatNutrientValue(key, value));
        const target = Number(formatNutrientValue(key, goal));
        return (
          <div key={key}>
            <p className="mb-1.5 flex justify-between gap-2 text-sm">
              <span className="font-semibold">{label}</span>
              <span className="text-muted-foreground">
                {target > 0
                  ? t('appleLook.food.amountOfGoal', {
                      amount,
                      goal: target,
                      unit: 'g',
                      defaultValue: '{{amount}} of {{goal}} {{unit}}',
                    })
                  : `${amount} g`}
              </span>
            </p>
            {target > 0 && (
              <div
                aria-hidden="true"
                className="h-2 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className={`h-full rounded-full ${color}`}
                  style={{ width: `${Math.min((value / goal) * 100, 100)}%` }}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
