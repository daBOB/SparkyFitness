import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Activity, CalendarDays, Package, Plus } from 'lucide-react';
import DayNavigator from '@/components/DayNavigator';
import { Button } from '@/components/ui/button';
import AddMedicationDialog from '@/pages/Medications/AddMedicationDialog';
import { ListGroup, ListRow } from '../ListRow';

interface AppleMedicationsProps {
  selectedDate: string;
  onDateChange: (date: string) => void;
  showSymptoms: boolean;
  onOpen: (view: 'history' | 'cabinet' | 'symptoms') => void;
  /** The doses of the day. */
  children: ReactNode;
}

export const AppleMedications = ({
  selectedDate,
  onDateChange,
  showSymptoms,
  onOpen,
  children,
}: AppleMedicationsProps) => {
  const { t } = useTranslation();
  const addButton = (label: string) => (
    <Button variant="ghost" className="h-11 text-primary">
      <Plus aria-hidden="true" />
      {label}
    </Button>
  );

  return (
    <div className="space-y-5">
      <div className="flex border-b pb-2 sm:justify-end">
        <DayNavigator
          selectedDate={selectedDate}
          onDateChange={onDateChange}
          className="mb-0 flex items-center gap-2"
        />
      </div>
      {children}
      <div className="flex flex-wrap gap-2">
        <AddMedicationDialog
          trigger={addButton(t('medications.cabinet.addMed', 'Add medication'))}
        />
        <AddMedicationDialog
          defaultIsSupplement
          trigger={addButton(
            t('medications.cabinet.addSupplement', 'Add supplement')
          )}
        />
      </div>
      <ListGroup>
        <ListRow
          label={t('appleLook.medication.cabinet', 'Medicine cabinet')}
          icon={Package}
          chevron
          onClick={() => onOpen('cabinet')}
        />
        <ListRow
          label={t('appleLook.medication.history', 'History')}
          detail={t(
            'appleLook.medication.historyDetail',
            'Skip, snooze, notes and times'
          )}
          icon={CalendarDays}
          chevron
          onClick={() => onOpen('history')}
        />
        {showSymptoms && (
          <ListRow
            label={t('medications.tabs.symptoms', 'Symptoms')}
            icon={Activity}
            chevron
            onClick={() => onOpen('symptoms')}
          />
        )}
      </ListGroup>
    </div>
  );
};
