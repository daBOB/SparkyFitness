import { energyHeadline } from '@/apple/food/energyHeadline';
import { getCalorieBudget } from '@/utils/calorieBudget';

const same = (kcal: number) => kcal;
const day = (
  goal: number,
  eaten: number,
  burned: number,
  remaining: number
) => ({
  goal,
  eaten,
  burned,
  remaining,
  progress: 50,
});

describe('energyHeadline', () => {
  it('shows a goal that equals eaten plus left when burned energy is earned back', () => {
    expect(
      energyHeadline(day(2200, 1315, 874, 1759), undefined, same)
    ).toMatchObject({ left: 1759, eaten: 1315, burned: 874, goal: 3074 });
  });

  it('keeps the plain goal when nothing was burned', () => {
    // One calorie of credit is only the server's rounding.
    expect(energyHeadline(day(2200, 500, 0, 1701), undefined, same).goal).toBe(
      2200
    );
  });

  it('goes negative when more was eaten than the goal', () => {
    expect(energyHeadline(day(2000, 2300, 0, -300), undefined, same).left).toBe(
      -300
    );
  });

  it('uses the range budget for a target range', () => {
    const balance = day(1800, 1225, 681, 1256);
    const range = {
      goalType: 'target' as const,
      targetMin: 1600,
      targetMax: 2000,
    };
    expect(energyHeadline(balance, range, same)).toMatchObject({
      left: getCalorieBudget(balance, range) - 1225,
      goal: getCalorieBudget(balance, range),
      band: { min: 1600, max: 2000, eaten: 1225 },
    });
  });

  it('converts every number', () => {
    expect(
      energyHeadline(day(2000, 500, 0, 1500), undefined, (k) => k * 4.184)
    ).toMatchObject({ left: 6276, eaten: 2092, goal: 8368 });
  });
});
