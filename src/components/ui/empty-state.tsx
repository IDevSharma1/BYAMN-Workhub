import { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick?: () => void;
    href?: string;
    variant?: 'default' | 'outline' | 'secondary';
  };
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className
}: EmptyStateProps) {
  return (
    <div className={cn(
      "text-center py-16 bg-muted/20 rounded-2xl border-2 border-dashed border-border/50",
      className
    )}>
      {icon && (
        <div className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4 flex items-center justify-center">
          {icon}
        </div>
      )}
      <h2 className="font-display text-xl font-bold text-foreground mb-2">
        {title}
      </h2>
      <p className="text-muted-foreground mb-6 max-w-md mx-auto">
        {description}
      </p>
      {action && (
        action.href ? (
          <a
            href={action.href}
            className="inline-flex items-center justify-center"
          >
            {action.label}
          </a>
        ) : (
          <Button
            onClick={action.onClick}
            variant={action.variant || 'default'}
          >
            {action.label}
          </Button>
        )
      )}
    </div>
  );
};

export default EmptyState;