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
  /** Resolves to the saved check-in, or null when saving failed. */
  onCreate: (draft: CheckinDraft) => Promise<MoodEntry | null>;
  onUpdate: (entry: MoodEntry, draft: CheckinDraft) => Promise<boolean>;
}

/** How long another press corrects the mood just added. */
const CORRECTION_MS = 5 * 60_000;

/**
 * One press saves a mood. The first press adds a check-in, so an earlier mood
 * of the day is kept; further presses soon after correct the one just added.
 * Render with the person and day as `key`, so neither is mixed up.
 */
export const MoodButtons = ({
  selectedDate,
  checkins,
  onCreate,
  onUpdate,
}: MoodButtonsProps) => {
  const { t } = useTranslation();
  const { timezone } = usePreferences();
  const [created, setCreated] = useState<{
    entry: MoodEntry;
    at: number;
  } | null>(null);
  const saving = useRef(false);

  // The list has later changes, such as a note; until it loads, the saved one.
  const added =
    created &&
    (checkins.find((c) => c.id === created.entry.id) ?? created.entry);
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
    if (saving.current) return;
    saving.current = true;
    try {
      if (added && Date.now() - created.at < CORRECTION_MS) {
        await onUpdate(added, { ...draftFromEntry(added, timezone), mood });
        return;
      }
      const entry = await onCreate({
        mood,
        energy: null,
        focus: null,
        notes: '',
        tags: [],
        time: defaultCheckinTime(selectedDate, timezone),
      });
      if (entry) setCreated({ entry, at: Date.now() });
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
