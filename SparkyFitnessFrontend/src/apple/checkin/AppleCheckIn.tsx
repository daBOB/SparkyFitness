import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import type { CheckinDraft } from '@workspace/shared';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { usePreferences } from '@/contexts/PreferencesContext';
import type { MoodEntry } from '@/types/mood';
import { formatWeight } from '@/utils/numberFormatting';
import { ListGroup, ListRow } from '../ListRow';
import { LoadFailed } from '../LoadFailed';
import { isUnknown, type LoadableQuery } from '../loading';
import { MoodButtons } from './MoodButtons';
import { SleepCard } from './SleepCard';

interface AppleCheckInProps {
  selectedDate: string;
  /** The page's own sections, already without turned-off features. */
  tabs: {
    id: string;
    label: string;
    icon: ComponentType<{ className?: string }>;
  }[];
  /** As recorded: metric, empty when not recorded. */
  weight: string;
  bodyFat: string;
  steps: string;
  bodyQuery: LoadableQuery;
  moodQuery: LoadableQuery;
  moodCheckins: MoodEntry[];
  onCreateCheckin: (draft: CheckinDraft) => Promise<MoodEntry | null>;
  onUpdateCheckin: (entry: MoodEntry, draft: CheckinDraft) => Promise<boolean>;
  onOpen: (tab: string) => void;
}

/** Sections with a place of their own above the list of the others. */
const SHOWN_ABOVE = ['measurements', 'sleep'];

export const AppleCheckIn = ({
  selectedDate,
  tabs,
  weight,
  bodyFat,
  steps,
  bodyQuery,
  moodQuery,
  moodCheckins,
  onCreateCheckin,
  onUpdateCheckin,
  onOpen,
}: AppleCheckInProps) => {
  const { t } = useTranslation();
  const { weightUnit } = usePreferences();
  const add = (
    <span className="text-primary">{t('appleLook.checkin.add', 'Add')}</span>
  );
  const body = [
    {
      label: t('checkIn.weight', 'Weight'),
      value: weight && formatWeight(Number(weight), weightUnit),
    },
    {
      label: t('appleLook.checkin.bodyFat', 'Body fat'),
      value: bodyFat && `${bodyFat} %`,
    },
    { label: t('checkIn.steps', 'Steps'), value: steps },
  ];

  return (
    <div className="space-y-5">
      <ListGroup title={t('appleLook.checkin.howAreYou', 'How do you feel?')}>
        {isUnknown(moodQuery) && (
          <LoadFailed
            message={t(
              'appleLook.checkin.moodLoadFailed',
              'Could not load your moods.'
            )}
            queries={[moodQuery]}
          />
        )}
        <div className="p-3">
          <MoodButtons
            key={selectedDate}
            selectedDate={selectedDate}
            checkins={moodCheckins}
            onCreate={onCreateCheckin}
            onUpdate={onUpdateCheckin}
          />
        </div>
        <ListRow
          label={t('appleLook.checkin.addNote', 'Add a note or tags')}
          chevron
          onClick={() => onOpen('fasting')}
        />
      </ListGroup>

      <ListGroup
        title={t('checkIn.tabs.sleep', 'Sleep')}
        action={
          <Button
            variant="ghost"
            className="h-11 text-primary"
            onClick={() => onOpen('sleep')}
          >
            {t('appleLook.checkin.edit', 'Edit')}
          </Button>
        }
      >
        <SleepCard selectedDate={selectedDate} onAdd={() => onOpen('sleep')} />
      </ListGroup>

      <ListGroup title={t('appleLook.checkin.body', 'Body')}>
        {isUnknown(bodyQuery) ? (
          <LoadFailed
            message={t(
              'appleLook.checkin.bodyLoadFailed',
              'Could not load your body values.'
            )}
            queries={[bodyQuery]}
          />
        ) : bodyQuery.data === undefined ? (
          <Skeleton className="m-4 h-28" />
        ) : (
          body.map(({ label, value }) => (
            <ListRow
              key={label}
              label={label}
              value={value || add}
              onClick={() => onOpen('measurements')}
            />
          ))
        )}
        <ListRow
          label={t('appleLook.checkin.allMeasurements', 'All measurements')}
          chevron
          onClick={() => onOpen('measurements')}
        />
      </ListGroup>

      <ListGroup title={t('appleLook.checkin.alsoHere', 'Also here')}>
        {tabs
          .filter((tab) => !SHOWN_ABOVE.includes(tab.id))
          .map(({ id, label, icon }) => (
            <ListRow
              key={id}
              label={label}
              icon={icon}
              chevron
              onClick={() => onOpen(id)}
            />
          ))}
      </ListGroup>
    </div>
  );
};
