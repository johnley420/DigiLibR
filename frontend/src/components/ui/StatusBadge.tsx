import { cn } from '../../utils/cn';
import type { ReactNode } from 'react';

export function StatusBadge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'success' | 'warning' }) {
  return <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold', {
    'bg-sage text-green': tone === 'success',
    'bg-cream/65 text-[#796134]': tone === 'warning',
    'bg-stone-100 text-stone-600': tone === 'neutral',
  })}>{children}</span>;
}
