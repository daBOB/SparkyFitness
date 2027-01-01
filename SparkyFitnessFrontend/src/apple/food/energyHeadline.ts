import {
  computeCalorieProgress,
  computeExerciseCredited,
  type CalorieBalance,
  type NutrientGoalPreferenceEntry,
} from '@workspace/shared';
import { getCalorieBudget } from '@/utils/calorieBudget';

export type HeadlineBalance = Pick<
  CalorieBalance,
  'goal' | 'eaten' | 'burned' | 'remaining' | 'progress'
>;

interface EnergyHeadline {
  left: number;
  eaten: number;
  burned: number;
  goal: number;
  progress: number;
  band?: { min: number; max: number; eaten: number };
}

/** The day's energy numbers, by the same rules as the original energy card. */
export function energyHeadline(
  balance: HeadlineBalance,
  preference: NutrientGoalPreferenceEntry | undefined,
  convert: (kcal: number) => number
): EnergyHeadline {
  const show = (kcal: number) => Math.round(convert(kcal));
  const { eaten, burned } = balance;
  const numbers = { eaten: show(eaten), burned: show(burned) };

  if (
    preference?.goalType === 'target' &&
    preference.targetMin != null &&
    preference.targetMax != null
  ) {
    const budget = getCalorieBudget(balance, preference);
    return {
      ...numbers,
      left: show(budget - eaten),
      goal: show(budget),
      progress: computeCalorieProgress(eaten, budget - eaten),
      band: {
        min: show(preference.targetMin),
        max: show(preference.targetMax),
        eaten: numbers.eaten,
      },
    };
  }

  // With burned energy earned back, the goal shown includes it, so that eaten
  // and left add up. Without any, a small credit is only server rounding.
  const credited =
    burned > 0
      ? computeExerciseCredited(balance.remaining, balance.goal, eaten)
      : 0;
  return {
    ...numbers,
    left: show(balance.remaining),
    goal: show(balance.goal + credited),
    progress: balance.progress,
  };
}
