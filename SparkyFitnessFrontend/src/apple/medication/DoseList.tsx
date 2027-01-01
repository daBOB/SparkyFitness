import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import {
  formatDoseWithTotal,
  type MedicationWithMeal,
  type SharedScheduleRule,
} from '@workspace/shared';
import ConfirmationDialog from '@/components/ui/ConfirmationDialog';
import { usePreferences } from '@/contexts/PreferencesContext';
import { cn } from '@/lib/utils';
import { translateMealRelation } from '@/pages/Medications/medicationUtils';
import type { MedicationDetail, MedicationEntry } from '@/types/medications';
import { formatTimeOfDayString } from '@/utils/timeFormatters';
import { ListGroup, ListRow } from '../ListRow';
import { useSecondTap } from './useSecondTap';

interface Due {
  medication: MedicationDetail;
  schedule: SharedScheduleRule & { id: string };
}

interface DoseListProps {
  dues: Due[];
  entryFor: (due: Due) => MedicationEntry | undefined;
  asNeeded: MedicationDetail[];
  /** How often an as-needed medication was logged on this day. */
  timesLogged: (med: MedicationDetail) => number;
  completed: number;
  /** Something is being saved; no dose can be changed meanwhile. */
  busy: boolean;
  onTake: (due: Due) => void;
  onUndo: (entry: MedicationEntry) => void;
  onLogAsNeeded: (med: MedicationDetail) => void;
}

const nameOf = (med: MedicationDetail) => med.display_name || med.name;

/** Undoing these loses more than the dose: a note, or an injection's record. */
const losesDetails = (entry: MedicationEntry) =>
  Boolean(entry.notes) || entry.entry_type === 'injection';

export const DoseList = ({
  dues,
  entryFor,
  asNeeded,
  timesLogged,
  completed,
  busy,
  onTake,
  onUndo,
  onLogAsNeeded,
}: DoseListProps) => {
  const { t } = useTranslation();
  const { timeFormat } = usePreferences();
  const [undoing, setUndoing] = useState<MedicationEntry | null>(null);

  const isSecondTap = useSecondTap(busy);

  const press = (due: Due, entry: MedicationEntry | undefined) => {
    const open = !entry || entry.status === 'snoozed';
    if (!open && losesDetails(entry)) {
      setUndoing(entry);
      return;
    }
    if (isSecondTap(`${due.medication.id}-${due.schedule.id}`)) return;
    if (open) onTake(due);
    else onUndo(entry);
  };
  const logAsNeeded = (med: MedicationDetail) => {
    if (!isSecondTap(med.id)) onLogAsNeeded(med);
  };

  const detail = (due: Due, entry: MedicationEntry | undefined) => {
    const parts = [
      formatDoseWithTotal(due.medication, due.schedule),
      due.schedule.time_of_day
        ? formatTimeOfDayString(due.schedule.time_of_day, timeFormat)
        : t('medications.schedule.anyTime', 'Any time'),
      due.schedule.with_meal &&
        translateMealRelation(due.schedule.with_meal as MedicationWithMeal),
      entry?.status === 'skipped' &&
        t('appleLook.medication.skipped', 'Skipped'),
      entry?.status === 'snoozed' && t('medications.today.snoozed', 'Snoozed'),
    ];
    return parts.filter(Boolean).join(' · ');
  };

  return (
    <div className="space-y-5">
      <ListGroup
        title={t('medications.today.dueToday', 'Due today')}
        action={
          dues.length > 0 && (
            <span className="self-center text-sm text-muted-foreground">
              {t('appleLook.medication.progress', {
                completed,
                total: dues.length,
                defaultValue: '{{completed}} of {{total}} done',
              })}
            </span>
          )
        }
      >
        {dues.length === 0 && (
          <ListRow
            className="text-muted-foreground"
            label={t('appleLook.medication.nothingDue', 'Nothing due')}
          />
        )}
        {dues.map((due) => {
          const entry = entryFor(due);
          const taken =
            entry?.status === 'taken' || entry?.status === 'prn_taken';
          return (
            <button
              key={`${due.medication.id}-${due.schedule.id}`}
              type="button"
              aria-pressed={taken}
              disabled={busy}
              onClick={() => press(due, entry)}
              className="flex min-h-[54px] w-full items-center gap-3 px-4 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2',
                  taken
                    ? 'border-(--apple-green) bg-(--apple-green) text-white'
                    : 'border-muted-foreground'
                )}
              >
                {taken && <Check className="h-4 w-4" />}
              </span>
              <span className="min-w-0 flex-1 break-words">
                {nameOf(due.medication)}
                <span className="block text-sm text-muted-foreground">
                  {detail(due, entry)}
                </span>
              </span>
            </button>
          );
        })}
      </ListGroup>

      {asNeeded.length > 0 && (
        <ListGroup title={t('medications.today.asNeeded', 'As needed')}>
          {asNeeded.map((med) => {
            const times = timesLogged(med);
            return (
              <ListRow
                key={med.id}
                label={nameOf(med)}
                detail={
                  times > 0 &&
                  t('appleLook.medication.timesTaken', {
                    times,
                    defaultValue: 'Taken {{times}}×',
                  })
                }
                value={
                  <span className="text-primary">
                    {t('appleLook.medication.log', 'Log')}
                  </span>
                }
                disabled={busy}
                onClick={() => logAsNeeded(med)}
              />
            );
          })}
        </ListGroup>
      )}

      <ConfirmationDialog
        open={!!undoing}
        onOpenChange={(open) => !open && setUndoing(null)}
        onConfirm={() => {
          if (undoing) onUndo(undoing);
          setUndoing(null);
        }}
        title={t('appleLook.medication.undoTitle', 'Undo this dose?')}
        description={
          undoing?.entry_type === 'injection'
            ? t(
                'appleLook.medication.undoInjection',
                'The injection is removed, with its site and any note.'
              )
            : t('appleLook.medication.undoNote', 'Its note is deleted too.')
        }
        variant="destructive"
        confirmLabel={t('medications.today.undo', 'Undo')}
      />
    </div>
  );
};
