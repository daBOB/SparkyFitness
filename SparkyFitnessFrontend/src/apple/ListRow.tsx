import type { ReactNode } from 'react';
import { ChevronRight, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ListRowProps {
  label: ReactNode;
  detail?: ReactNode;
  value?: ReactNode;
  icon?: LucideIcon;
  chevron?: boolean;
  className?: string;
  onClick?: () => void;
  href?: string;
}

/** One line of a grouped list: a button, a link to another site, or plain. */
export const ListRow = ({
  label,
  detail,
  value,
  icon: Icon,
  chevron,
  className,
  onClick,
  href,
}: ListRowProps) => {
  const classes = cn(
    'flex min-h-[54px] w-full min-w-0 items-center gap-3 px-4 py-2 text-left',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
    className
  );
  const content = (
    <>
      {Icon && (
        <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
      )}
      <span className="min-w-0 flex-1 break-words">
        {label}
        {detail && (
          <span className="block text-sm text-muted-foreground">{detail}</span>
        )}
      </span>
      {value && <span className="shrink-0 text-muted-foreground">{value}</span>}
      {chevron && (
        <ChevronRight
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-muted-foreground"
        />
      )}
    </>
  );
  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={classes}
      >
        {content}
      </a>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes}>
        {content}
      </button>
    );
  }
  return <div className={classes}>{content}</div>;
};

interface ListGroupProps {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}

export const ListGroup = ({ title, action, children }: ListGroupProps) => (
  <section>
    {(title || action) && (
      <div className="mb-2 flex min-h-11 items-end justify-between gap-2 px-1">
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
        {action}
      </div>
    )}
    <div className="divide-y divide-border overflow-hidden rounded-2xl bg-card text-card-foreground">
      {children}
    </div>
  </section>
);
