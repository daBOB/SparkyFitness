import { mainSleep } from '@/apple/checkin/mainSleep';
import { MOOD_VALUES, nearestMoodIndex } from '@/apple/checkin/moodScale';
import type { SleepEntry } from '@/types';

describe('nearestMoodIndex', () => {
  it.each([
    [10, 0],
    [20, 0],
    [29, 0],
    [30, 1],
    [55, 2],
    [95, 4],
    [100, 4],
  ])('maps %i', (value, index) => {
    expect(nearestMoodIndex(value)).toBe(index);
  });

  it('selects nothing without a mood', () => {
    expect(nearestMoodIndex(null)).toBeNull();
  });

  it('finds every button from the value it saves', () => {
    expect(MOOD_VALUES.map(nearestMoodIndex)).toEqual([0, 1, 2, 3, 4]);
  });
});

describe('mainSleep', () => {
  const sleep = (id: string, duration_in_seconds: number) =>
    ({ id, duration_in_seconds }) as SleepEntry;

  it('is the longest sleep, not the last one', () => {
    expect(mainSleep([sleep('night', 27000), sleep('nap', 1800)])?.id).toBe(
      'night'
    );
  });
  it('is null without sleep', () => expect(mainSleep([])).toBeNull());
});
