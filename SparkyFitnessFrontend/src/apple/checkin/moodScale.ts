/** What the five mood buttons save on SparkyFitness's scale of 10 to 100. */
export const MOOD_VALUES = [20, 40, 60, 80, 100];

/** The button closest to a stored mood; halfway goes to the higher one. */
export const nearestMoodIndex = (value: number | null): number | null =>
  value === null ? null : Math.min(Math.max(Math.round(value / 20), 1), 5) - 1;
