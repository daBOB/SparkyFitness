import { useTranslation } from 'react-i18next';
import { hasMeasuredSleepStages } from '@workspace/shared';
import { Skeleton } from '@/components/ui/skeleton';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useSleepEntriesQuery } from '@/hooks/CheckIn/useSleep';
import { formatTimeInZone, sleepEntryZone } from '@/utils/timeFormatters';
import { ListRow } from '../ListRow';
import { LoadFailed } from '../LoadFailed';
import { isUnknown } from '../loading';
import { mainSleep } from './mainSleep';

interface SleepCardProps {
  selectedDate: string;
  onAdd: () => void;
}

export const SleepCard = ({ selectedDate, onAdd }: SleepCardProps) => {
  const { t } = useTranslation();
  const { timezone, timeFormat } = usePreferences();
  const sleepQuery = useSleepEntriesQuery(selectedDate, selectedDate);
  const { data: entries = [], isLoading } = sleepQuery;
  const sleep = mainSleep(entries);

  if (isLoading) return <Skeleton className="m-4 h-16" />;
  if (isUnknown(sleepQuery)) {
    return (
      <LoadFailed
        message={t(
          'appleLook.checkin.sleepLoadFailed',
          'Could not load your sleep.'
        )}
        queries={[sleepQuery]}
      />
    );
  }
  if (!sleep) {
    return (
      <ListRow
        className="text-primary"
        label={t('appleLook.checkin.addSleep', 'Add sleep')}
        onClick={onAdd}
      />
    );
  }

  const duration = (seconds: number) => {
    const minutes = Math.round(seconds / 60);
    return t('appleLook.checkin.duration', {
      hours: Math.floor(minutes / 60),
      minutes: minutes % 60,
      defaultValue: '{{hours}} h {{minutes}} min',
    });
  };
  const time = (instant: string) =>
    formatTimeInZone(instant, sleepEntryZone(sleep, timezone), timeFormat);
  const stages = hasMeasuredSleepStages(sleep)
    ? [
        {
          label: t('appleLook.checkin.deep', 'Deep'),
          seconds: sleep.deep_sleep_seconds,
          color: 'bg-(--apple-purple)',
        },
        {
          label: t('appleLook.checkin.light', 'Light'),
          seconds: sleep.light_sleep_seconds,
          color: 'bg-primary',
        },
        {
          label: t('appleLook.checkin.rem', 'REM'),
          seconds: sleep.rem_sleep_seconds,
          color: 'bg-(--apple-teal)',
        },
        {
          label: t('appleLook.checkin.awake', 'Awake'),
          seconds: sleep.awake_sleep_seconds,
          color: 'bg-(--apple-orange)',
        },
      ].flatMap((stage) => {
        const seconds = Number(stage.seconds ?? 0);
        return seconds > 0 ? [{ ...stage, seconds }] : [];
      })
    : [];

  return (
    <div className="p-4">
      <p className="text-4xl font-bold tracking-tight">
        {duration(sleep.time_asleep_in_seconds ?? sleep.duration_in_seconds)}
      </p>
      <p className="text-sm text-muted-foreground">
        {t('appleLook.checkin.fromTo', {
          from: time(sleep.bedtime),
          to: time(sleep.wake_time),
          defaultValue: '{{from}} to {{to}}',
        })}
      </p>
      {entries.length > 1 && (
        <p className="text-sm text-muted-foreground">
          {t('appleLook.checkin.entries', {
            number: entries.length,
            defaultValue: '{{number}} entries',
          })}
        </p>
      )}
      {stages.length > 0 && (
        <>
          <div aria-hidden="true" className="my-3 flex h-4 gap-0.5">
            {stages.map(({ label, seconds, color }) => (
              <span
                key={label}
                className={`rounded ${color}`}
                style={{ flex: seconds }}
              />
            ))}
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {stages.map(({ label, seconds, color }) => (
              <li key={label} className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${color}`}
                />
                {`${label} ${duration(seconds)}`}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};
