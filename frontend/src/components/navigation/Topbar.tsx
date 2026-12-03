import { ChevronRight, Menu } from 'lucide-react';
import { StatusBadge } from '../ui/StatusBadge';
import { AccountMenu } from './AccountMenu';
import type { Role } from '../../types/auth';
import { roleLabels } from '../../utils/roles';

export function Topbar({ role, title, name, preview, onOpenMenu }: { role: Role; title: string; name: string; preview: boolean; onOpenMenu: () => void }) {
  return (
    <header className="sticky top-0 z-20 flex h-20 items-center justify-between gap-3 border-b border-line bg-paper/95 px-5 backdrop-blur-md md:px-9">
      <div className="flex min-w-0 items-center gap-3">
        <button className="icon-button lg:hidden" type="button" aria-label="Open navigation menu" onClick={onOpenMenu}><Menu size={21} aria-hidden="true" /></button>
        <div className="flex min-w-0 items-center gap-2 text-xs text-muted">
          <span className="hidden sm:inline">Workspace</span><ChevronRight size={13} className="hidden sm:block" />
          <span className="truncate font-medium text-ink">{title}</span>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3 sm:gap-5">
        <span className="hidden md:inline-flex"><StatusBadge tone="success">{roleLabels[role]} panel</StatusBadge></span>
        <div className="hidden border-l border-line pl-5 text-right sm:block"><p className="max-w-36 truncate text-xs font-semibold text-ink">{name}</p><p className="mt-1 text-[10px] text-muted">{preview ? 'Layout preview' : 'Verified session'}</p></div>
        <AccountMenu role={role} preview={preview} name={name} />
      </div>
    </header>
  );
}
