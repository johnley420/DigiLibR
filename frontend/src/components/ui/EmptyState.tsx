import { BookOpen } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  action?: ReactNode;
}

export function EmptyState({ title, description, icon: Icon = BookOpen, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center px-5 py-14 text-center">
      <span className="mb-5 grid size-14 place-items-center rounded-2xl border border-green/10 bg-sage text-green"><Icon size={25} strokeWidth={1.5} /></span>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-7 text-muted">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
