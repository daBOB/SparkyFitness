import type { ComponentProps } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { DoseList } from '@/apple/medication/DoseList';

jest.mock('react-i18next', () =>
  jest.requireActual('@/tests/mocks/reactI18next')
);
jest.mock('@/contexts/PreferencesContext', () => ({
  usePreferences: () => ({ timeFormat: 'HH:mm' }),
}));

const due = (id: string) => ({
  medication: { id, name: `Med ${id}`, dose_amount: 1, dose_unit: 'tablet' },
  schedule: { id: `s-${id}`, time_of_day: '08:00' },
});
const handlers = {
  onTake: jest.fn(),
  onUndo: jest.fn(),
  onLogAsNeeded: jest.fn(),
};
const list = (entries: Record<string, object> = {}, over = {}) => {
  const props = {
    dues: [due('a'), due('b'), due('c')],
    entryFor: (d: { medication: { id: string } }) => entries[d.medication.id],
    asNeeded: [],
    timesLogged: () => 0,
    completed: 0,
    busy: false,
    ...handlers,
    ...over,
  } as unknown as ComponentProps<typeof DoseList>;
  return <DoseList {...props} />;
};
const show = (...args: Parameters<typeof list>) => render(list(...args));
const dose = (id: string) =>
  screen.getByRole('button', { name: new RegExp(`Med ${id}`) });

describe('DoseList', () => {
  beforeEach(() => jest.clearAllMocks());

  it('takes an open dose once', () => {
    show();
    expect(dose('a')).toHaveAttribute('aria-pressed', 'false');
    expect(dose('a')).toHaveTextContent('08:00');
    fireEvent.click(dose('a'));
    expect(handlers.onTake).toHaveBeenCalledTimes(1);
    expect(handlers.onTake).toHaveBeenCalledWith(due('a'));
  });

  it('undoes a plain taken dose at once', () => {
    const entry = { id: 'e', status: 'taken', notes: null };
    show({ a: entry });
    expect(dose('a')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(dose('a'));
    expect(handlers.onUndo).toHaveBeenCalledWith(entry);
    expect(handlers.onTake).not.toHaveBeenCalled();
  });

  it.each([
    ['a note', { id: 'e', status: 'taken', notes: 'felt dizzy' }],
    [
      'an injection',
      { id: 'e', status: 'taken', notes: null, entry_type: 'injection' },
    ],
    ['a skipped dose with a note', { id: 'e', status: 'skipped', notes: 'x' }],
  ])('asks before undoing %s', (_name, entry) => {
    show({ a: entry });
    fireEvent.click(dose('a'));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(handlers.onUndo).not.toHaveBeenCalled();

    fireEvent.click(dose('a'));
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(handlers.onUndo).toHaveBeenCalledTimes(1);
    expect(handlers.onUndo).toHaveBeenCalledWith(entry);
  });

  it('says a dose was skipped and never takes it by accident', () => {
    show({ a: { id: 'e', status: 'skipped', notes: null } });
    expect(dose('a')).toHaveAttribute('aria-pressed', 'false');
    expect(dose('a')).toHaveTextContent('Skipped');
    fireEvent.click(dose('a'));
    expect(handlers.onTake).not.toHaveBeenCalled();
    expect(handlers.onUndo).toHaveBeenCalledTimes(1);
  });

  it('can still take a snoozed dose', () => {
    show({ a: { id: 'e', status: 'snoozed', notes: null } });
    expect(dose('a')).toHaveTextContent('Snoozed');
    fireEvent.click(dose('a'));
    expect(handlers.onTake).toHaveBeenCalledTimes(1);
  });

  it('blocks every dose while one is saving', () => {
    show({}, { busy: true, asNeeded: [due('p').medication] });
    fireEvent.click(dose('a'));
    fireEvent.click(dose('p'));
    expect(handlers.onTake).not.toHaveBeenCalled();
    expect(handlers.onLogAsNeeded).not.toHaveBeenCalled();
  });

  it('does not undo or repeat a dose when the second tap comes late', () => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
    const asNeeded = [due('p').medication];
    const { rerender } = show({}, { asNeeded });
    const save = (entries: Record<string, object>) => {
      rerender(list(entries, { asNeeded, busy: true }));
      now.mockReturnValue(Date.now() + 3_000);
      rerender(list(entries, { asNeeded }));
      now.mockReturnValue(Date.now() + 300);
    };
    const taken = { a: { id: 'e', status: 'taken', notes: null } };

    fireEvent.click(dose('a'));
    save(taken);
    fireEvent.click(dose('a'));
    expect(handlers.onUndo).not.toHaveBeenCalled();
    // Another medication is not held up.
    fireEvent.click(dose('b'));
    expect(handlers.onTake).toHaveBeenCalledTimes(2);

    fireEvent.click(dose('p'));
    save(taken);
    fireEvent.click(dose('p'));
    expect(handlers.onLogAsNeeded).toHaveBeenCalledTimes(1);

    now.mockReturnValue(Date.now() + 2_000);
    fireEvent.click(dose('a'));
    expect(handlers.onUndo).toHaveBeenCalledTimes(1);
    now.mockRestore();
  });

  it('shows the progress of the day', () => {
    show({}, { completed: 2 });
    expect(screen.getByText('2 of 3 done')).toBeInTheDocument();
  });

  it('logs an as-needed medication and shows how often', () => {
    const med = due('p').medication;
    show({}, { dues: [], asNeeded: [med], timesLogged: () => 2 });
    expect(screen.getByText('Nothing due')).toBeInTheDocument();
    expect(dose('p')).toHaveTextContent('Taken 2×');
    fireEvent.click(dose('p'));
    expect(handlers.onLogAsNeeded).toHaveBeenCalledWith(med);
  });
});
