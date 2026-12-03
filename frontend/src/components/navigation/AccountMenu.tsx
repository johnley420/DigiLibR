import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LayoutDashboard, LogOut, ShieldCheck, UserRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { StatusBadge } from '../ui/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { getApiErrorMessage } from '../../services/api';
import { roleLabels } from '../../utils/roles';
import { cn } from '../../utils/cn';
import type { Role } from '../../types/auth';

function initials(name: string) {
  return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('') || 'U';
}

export function AccountMenu({ role, preview, name }: { role: Role; preview: boolean; name: string }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { user, logout, refresh } = useAuth();
  const navigate = useNavigate();
  const profilePath = `${preview ? '/preview' : ''}/${role}/profile`;
  const dashboardPath = `${preview ? '/preview' : ''}/${role}/dashboard`;

  useEffect(() => {
    if (!open) return;
    const handlePointer = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  async function signOut() {
    if (preview) return;
    setLoading(true);
    try {
      await logout();
      navigate(`/${role}/login`, { replace: true });
      toast.success('You have been signed out.');
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      await refresh();
    } finally {
      setLoading(false);
      setOpen(false);
    }
  }

  return (
    <div className="relative" ref={menuRef}>
      <button type="button" className={cn('flex items-center gap-2 rounded-full border border-green/10 bg-white py-1 pl-1 pr-2 shadow-soft hover:border-green/25 hover:bg-sage/60', open && 'border-green/30 bg-sage/60')} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span className="grid size-10 place-items-center rounded-full bg-sage text-xs font-semibold text-green">{initials(name)}</span>
        <ChevronDown size={15} className="hidden text-muted sm:block" aria-hidden="true" />
        <span className="sr-only">Open account menu</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-14 z-50 w-[min(19rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-line bg-white shadow-xl">
          <div className="border-b border-line bg-sage/50 p-4">
            <p className="truncate text-sm font-semibold text-ink">{name}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2"><StatusBadge tone="success">{roleLabels[role]}</StatusBadge></div>
          </div>
          <div className="p-2 text-sm">
            <Link role="menuitem" to={dashboardPath} onClick={() => setOpen(false)} className="account-menu-link"><LayoutDashboard size={17} />Dashboard</Link>
            <Link role="menuitem" to={profilePath} onClick={() => setOpen(false)} className="account-menu-link"><UserRound size={17} />Profile</Link>
            {!preview && <button role="menuitem" type="button" onClick={() => { void signOut(); }} disabled={loading} className="account-menu-link w-full disabled:opacity-60"><LogOut size={17} />{loading ? 'Signing out...' : 'Logout'}</button>}
          </div>
          {!preview && user && <div className="border-t border-line px-4 py-3 text-[11px] leading-5 text-muted"><ShieldCheck size={14} className="mr-1 inline text-green" />Access is verified by the server for every request.</div>}
        </div>
      )}
    </div>
  );
}
