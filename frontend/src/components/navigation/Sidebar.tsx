import { ArrowUpRight, Sprout } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { LogoutButton } from './LogoutButton';
import { Brand } from '../brand/Brand';
import { navigation } from '../../router/navigation';
import { roleLabels } from '../../utils/roles';
import { cn } from '../../utils/cn';
import type { Role } from '../../types/auth';

interface SidebarProps {
  role: Role;
  preview?: boolean;
  onNavigate?: () => void;
}

export function Sidebar({ role, preview = false, onNavigate }: SidebarProps) {
  const basePath = preview ? `/preview/${role}` : `/${role}`;
  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <Link to={`${basePath}/dashboard`} className="px-7 pb-9 pt-8" onClick={onNavigate} aria-label="DigiLibR dashboard"><Brand /></Link>
      <div className="px-7"><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">{roleLabels[role]} workspace</p></div>
      <nav aria-label={`${roleLabels[role]} navigation`} className="mt-4 flex-1 space-y-1 overflow-y-auto px-4">
        {navigation[role].map(({ label, path, icon: Icon }) => (
          <NavLink key={path} end to={`${basePath}/${path}`} onClick={onNavigate}
            className={({ isActive }) => cn('sidebar-link', isActive && 'sidebar-link-active')}>
            <Icon size={19} strokeWidth={1.7} aria-hidden="true" /><span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="m-5 rounded-xl border border-green/10 bg-sage/70 p-4">
        <Sprout className="mb-3 text-green" size={23} strokeWidth={1.5} />
        <p className="font-display text-lg leading-snug text-green">A little curiosity.<br />A world of possibility.</p>
        <p className="mt-2 text-[11px] leading-5 text-muted">A shared home for your school’s ideas.</p>
      </div>
      <div className="border-t border-line p-4">
        {preview ? (
          <Link to={`/${role}/login`} className="sidebar-link" onClick={onNavigate}><ArrowUpRight size={18} />Back to sign in</Link>
        ) : (
          <LogoutButton role={role} onNavigate={onNavigate} />
        )}
        <p className="mt-3 text-center text-[10px] leading-4 text-muted/80">DigiLibR<br />Calinan National Highschool</p>
      </div>
    </div>
  );
}
