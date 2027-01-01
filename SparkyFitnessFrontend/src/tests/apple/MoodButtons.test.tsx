import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import type { CheckinDraft } from '@workspace/shared';
import { MoodButtons } from '@/apple/checkin/MoodButtons';
import type { MoodEntry } from '@/types/mood';

jest.mock('react-i18next', () =>
  jest.requireActual('@/tests/mocks/reactI18next')
);
jest.mock('@/contexts/PreferencesContext', () => ({
  usePreferences: () => ({ timezone: 'UTC' }),
}));

const entry = (id: string, time: string, over: Partial<MoodEntry> = {}) =>
  ({
    id,
    mood_value: 55,
    mood_tags: [],
    notes: null,
    energy_value: null,
    focus_value: null,
    entry_date: '2026-12-30',
    entry_timestamp: `2026-12-30T${time}:00.000Z`,
    ...over,
  }) as MoodEntry;

const onCreate = jest.fn<Promise<boolean>, [CheckinDraft]>();
const onUpdate = jest.fn<Promise<boolean>, [MoodEntry, CheckinDraft]>();
const view = (checkins: MoodEntry[], date = '2026-12-30') => (
  <MoodButtons
    key={date}
    selectedDate={date}
    checkins={checkins}
    onCreate={onCreate}
    onUpdate={onUpdate}
  />
);
const button = (name: string) => screen.getByRole('button', { name });
const press = (name: string) =>
  act(async () => {
    fireEvent.click(button(name));
  });

describe('MoodButtons', () => {
  beforeEach(() => {
    onCreate.mockReset().mockResolvedValue(true);
    onUpdate.mockReset().mockResolvedValue(true);
  });

  it('highlights the nearest button of a value set elsewhere and saves nothing', () => {
    render(view([entry('a', '08:00')]));
    expect(button('Okay')).toHaveAttribute('aria-pressed', 'true');
    expect(button('Good')).toHaveAttribute('aria-pressed', 'false');
    expect(onCreate).not.toHaveBeenCalled();
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('shows the latest mood of the day, skipping check-ins without one', () => {
    render(
      view([
        entry('late', '20:00', { mood_value: 100 }),
        entry('early', '08:00', { mood_value: 20 }),
        entry('note', '21:00', { mood_value: null, notes: 'x' }),
      ])
    );
    expect(button('Great')).toHaveAttribute('aria-pressed', 'true');
  });

  it('adds a check-in with only the mood', async () => {
    render(view([]));
    await press('Good');
    expect(onCreate).toHaveBeenCalledWith({
      mood: 80,
      energy: null,
      focus: null,
      notes: '',
      tags: [],
      time: '12:00',
    });
  });

  it('keeps an earlier check-in and adds a new one', async () => {
    render(view([entry('morning', '08:00')]));
    await press('Great');
    expect(onCreate).toHaveBeenCalledTimes(1);
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('corrects the check-in just added, with its note and tags', async () => {
    const morning = entry('morning', '18:00');
    const { rerender } = render(view([morning]));
    await press('Good');
    const added = entry('new', '12:00', {
      mood_value: 80,
      notes: 'ran',
      mood_tags: ['calm'],
    });
    rerender(view([added, morning]));
    // The one just added counts, even if another one has a later time.
    expect(button('Good')).toHaveAttribute('aria-pressed', 'true');
    await press('Low');
    expect(onCreate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith(
      added,
      expect.objectContaining({
        mood: 40,
        notes: 'ran',
        tags: ['calm'],
        time: '12:00',
      })
    );
  });

  it('saves once for two fast presses', async () => {
    let finish: (ok: boolean) => void = () => {};
    onCreate.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(view([]));
    fireEvent.click(button('Good'));
    fireEvent.click(button('Good'));
    fireEvent.click(button('Great'));
    expect(onCreate).toHaveBeenCalledTimes(1);
    await act(async () => finish(true));
  });

  it('waits for the saved check-in to arrive before it can be corrected', async () => {
    const { rerender } = render(view([]));
    await press('Good');
    await press('Low');
    expect(onCreate).toHaveBeenCalledTimes(1);
    rerender(view([entry('new', '12:00', { mood_value: 80 })]));
    await press('Low');
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it('starts over on another day', async () => {
    const { rerender } = render(view([]));
    await press('Good');
    rerender(view([entry('other', '08:00')], '2026-12-31'));
    await press('Low');
    expect(onUpdate).not.toHaveBeenCalled();
    expect(onCreate).toHaveBeenCalledTimes(2);
  });

  it('keeps the old highlight and allows another try when saving fails', async () => {
    onCreate.mockResolvedValueOnce(false);
    render(view([entry('a', '08:00')]));
    await press('Great');
    expect(button('Okay')).toHaveAttribute('aria-pressed', 'true');
    await press('Great');
    expect(onCreate).toHaveBeenCalledTimes(2);
  });
});
