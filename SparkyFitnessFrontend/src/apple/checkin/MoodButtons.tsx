import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  defaultCheckinTime,
  draftFromEntry,
  type CheckinDraft,
} from '@workspace/shared';
import { usePreferences } from '@/contexts/PreferencesContext';
import { cn } from '@/lib/utils';
import type { MoodEntry } from '@/types/mood';
import { MOOD_VALUES, nearestMoodIndex } from './moodScale';

interface MoodButtonsProps {
  selectedDate: string;
  checkins: MoodEntry[];
  /** Both resolve to whether saving worked. */
  onCreate: (draft: CheckinDraft) => Promise<boolean>;
  onUpdate: (entry: MoodEntry, draft: CheckinDraft) => Promise<boolean>;
}

/**
 * One press saves a mood. The first press of a visit adds a check-in, so an
 * earlier mood of the day is kept; further presses correct the one just added.
 * Render with the day as `key`: a visit ends when the day changes.
 */
export const MoodButtons = ({
  selectedDate,
  checkins,
  onCreate,
  onUpdate,
}: MoodButtonsProps) => {
  const { t } = useTranslation();
  const { timezone } = usePreferences();
  /** The check-ins there were before this visit added one. */
  const [idsBefore, setIdsBefore] = useState<string[] | null>(null);
  const saving = useRef(false);

  const added = idsBefore
    ? checkins.find((c) => !idsBefore.includes(c.id))
    : undefined;
  const latest = checkins
    .filter((c) => c.mood_value !== null)
    .reduce<MoodEntry | null>(
      (best, c) =>
        !best ||
        Date.parse(c.entry_timestamp) > Date.parse(best.entry_timestamp)
          ? c
          : best,
      null
    );
  const selected = nearestMoodIndex((added ?? latest)?.mood_value ?? null);

  const press = async (mood: number) => {
    // Until the added check-in is in the list it cannot be corrected, and
    // another press would add a second one.
    if (saving.current || (idsBefore && !added)) return;
    saving.current = true;
    try {
      if (added) {
        await onUpdate(added, { ...draftFromEntry(added, timezone), mood });
        return;
      }
      const ids = checkins.map((c) => c.id);
      const saved = await onCreate({
        mood,
        energy: null,
        focus: null,
        notes: '',
        tags: [],
        time: defaultCheckinTime(selectedDate, timezone),
      });
      if (saved) setIdsBefore(ids);
    } finally {
      saving.current = false;
    }
  };

  const labels = [
    t('appleLook.checkin.awful', 'Awful'),
    t('appleLook.checkin.low', 'Low'),
    t('appleLook.checkin.okay', 'Okay'),
    t('appleLook.checkin.good', 'Good'),
    t('appleLook.checkin.great', 'Great'),
  ];

  return (
    <div className="flex rounded-xl bg-muted p-1">
      {MOOD_VALUES.map((mood, index) => (
        <button
          key={mood}
          type="button"
          aria-pressed={selected === index}
          onClick={() => void press(mood)}
          className={cn(
            'min-h-11 min-w-0 flex-1 rounded-lg px-0.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            selected === index &&
              'bg-primary font-semibold text-primary-foreground'
          )}
        >
          {labels[index]}
        </button>
      ))}
    </div>
  );
};
