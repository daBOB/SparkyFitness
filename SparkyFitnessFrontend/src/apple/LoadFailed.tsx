import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { isUnknown, type LoadableQuery } from './loading';

interface LoadFailedProps {
  message: string;
  /** Only those that failed are loaded again. */
  queries: LoadableQuery[];
}

export const LoadFailed = ({ message, queries }: LoadFailedProps) => {
  const { t } = useTranslation();
  return (
    <div role="alert" className="rounded-2xl bg-card p-4">
      <p>{message}</p>
      <Button
        variant="ghost"
        className="h-11 px-0 text-primary"
        onClick={() =>
          queries.filter(isUnknown).forEach((query) => void query.refetch())
        }
      >
        {t('appleLook.tryAgain', 'Try again')}
      </Button>
    </div>
  );
};
