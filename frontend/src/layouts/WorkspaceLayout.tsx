import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { FlaskConical } from 'lucide-react';
import { Sidebar } from '../components/navigation/Sidebar';
import { Topbar } from '../components/navigation/Topbar';
import { Modal } from '../components/ui/Modal';
import { navigation } from '../router/navigation';
import { roleLabels, roles } from '../utils/roles';
import { useAuth } from '../hooks/useAuth';
import type { Role } from '../types/auth';

export function WorkspaceLayout({ role, preview = false, children }: { role: Role; preview?: boolean; children?: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const { user } = useAuth();
  const prefix = preview ? `/preview/${role}/` : `/${role}/`;
  const section = location.pathname.slice(prefix.length);
  const title = navigation[role].find((item) => item.path === section)?.label ?? 'Research';

  return (
    <div className="min-h-dvh bg-paper">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line lg:block"><Sidebar role={role} preview={preview} /></aside>
      <Modal open={menuOpen} onClose={() => setMenuOpen(false)} title="Your workspace" drawer>
        <Sidebar role={role} preview={preview} onNavigate={() => setMenuOpen(false)} />
      </Modal>
      <div className="min-w-0 lg:pl-64">
        <Topbar role={role} title={title} name={preview ? `${roleLabels[role]} preview` : (user?.fullName ?? roleLabels[role])} preview={preview} onOpenMenu={() => setMenuOpen(true)} />
        {preview && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e7d8b8] bg-cream/50 px-5 py-2.5 text-[11px] text-[#705b36] md:px-9">
            <span className="flex items-center gap-2"><FlaskConical size={14} />Development preview · No authenticated session or repository data</span>
            <nav aria-label="Preview role" className="flex gap-4">{roles.map((item) => <Link key={item} to={`/preview/${item}/dashboard`} className={item === role ? 'font-bold underline underline-offset-4' : 'hover:underline'}>{roleLabels[item]}</Link>)}</nav>
          </div>
        )}
        <main id="main-content" tabIndex={-1} className="mx-auto max-w-[1480px] px-5 py-8 outline-none md:px-9 md:py-10">
          <div key={location.pathname} className="animate-page-in">{children ?? <Outlet />}</div>
        </main>
        <footer className="mx-5 flex flex-wrap justify-between gap-2 border-t border-line py-5 text-[10px] text-muted md:mx-9">
          <span>DigiLibR · Digital Library for Research</span><span>{preview ? 'Layout preview' : 'Calinan National Highschool'}</span>
        </footer>
      </div>
    </div>
  );
}
