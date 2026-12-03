import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn('rounded-2xl border border-line bg-white shadow-soft', className)}>{children}</section>;
}
