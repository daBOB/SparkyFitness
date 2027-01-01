import type { SleepEntry } from '@/types';

/** The day's longest sleep, so that a nap never stands in for the night. */
export const mainSleep = (entries: SleepEntry[]): SleepEntry | null =>
  entries.reduce<SleepEntry | null>(
    (best, entry) =>
      !best || entry.duration_in_seconds > best.duration_in_seconds
        ? entry
        : best,
    null
  );
