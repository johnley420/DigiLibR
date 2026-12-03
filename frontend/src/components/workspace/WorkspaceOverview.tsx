import { ArrowDownToLine, ArrowRight, BookMarked, BookOpen, ChartNoAxesCombined, CircleHelp, Database, Layers, ShieldCheck, Users } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { PageHeader } from '../ui/PageHeader';
import { Panel } from '../ui/Panel';
import { EmptyState } from '../ui/EmptyState';
import { StatusBadge } from '../ui/StatusBadge';
import { roleLabels } from '../../utils/roles';
import type { Role } from '../../types/auth';

const content = {
  student: {
    title: 'Your next idea starts here.',
    description: 'A space to explore, connect ideas, and build on the research of your school community.',
    banner: 'Every great discovery starts with a question.',
    bannerDescription: 'Explore different perspectives. Find the research that moves your thinking forward.',
    action: 'Explore research', path: 'research',
    cards: [
      { title: 'Research viewed', icon: BookOpen, description: 'Your reading activity' },
      { title: 'Research approaches', icon: Layers, description: 'Qualitative & quantitative' },
      { title: 'Your downloads', icon: ArrowDownToLine, description: 'Research you take with you' },
    ],
  },
  admin: {
    title: 'Nurture a culture of discovery.',
    description: 'Your workspace for caring for the research collection and supporting student learning.',
    banner: 'Give good research a place to grow.',
    bannerDescription: 'Preserve student work and make meaningful ideas accessible to the next researcher.',
    action: 'Research library', path: 'research',
    cards: [
      { title: 'Student community', icon: Users, description: 'Managed student accounts' },
      { title: 'Research collection', icon: BookMarked, description: 'Published school research' },
      { title: 'Research engagement', icon: ChartNoAxesCombined, description: 'Views & downloads' },
    ],
  },
  superadmin: {
    title: 'A wider view. A shared purpose.',
    description: 'Oversee your repository, support administrators, and keep your school’s knowledge accountable.',
    banner: 'A trusted foundation for shared knowledge.',
    bannerDescription: 'Connect your administrators and maintain a clear view of your research community.',
    action: 'Admin management', path: 'admins',
    cards: [
      { title: 'Administrators', icon: ShieldCheck, description: 'Access & account status' },
      { title: 'School community', icon: Users, description: 'Students across the school' },
      { title: 'Repository overview', icon: BookMarked, description: 'Uploads & research ownership' },
    ],
  },
};

export function WorkspaceOverview({ role }: { role: Role }) {
  const location = useLocation();
  const base = location.pathname.startsWith('/preview/') ? `/preview/${role}` : `/${role}`;
  const details = content[role];

  return (
    <>
      <PageHeader eyebrow={`${roleLabels[role]} dashboard`} title={details.title} description={details.description} />
      <section className="relative mb-7 overflow-hidden rounded-2xl bg-green px-6 py-8 text-white md:px-9 md:py-9">
        <div className="pointer-events-none absolute -right-9 -top-20 size-72 rounded-full border border-cream/15" /><div className="pointer-events-none absolute -bottom-36 right-20 size-72 rounded-full border border-cream/10" />
        <BookOpen className="absolute right-10 top-10 hidden rotate-[-10deg] text-cream/15 xl:block" size={130} strokeWidth={0.7} />
        <div className="relative max-w-xl"><span className="text-[10px] font-medium uppercase tracking-[0.2em] text-cream/75">The school research repository</span>
          <h2 className="mt-3 max-w-lg font-display text-2xl leading-snug text-cream md:text-[30px]">{details.banner}</h2>
          <p className="mt-3 max-w-md text-xs leading-6 text-white/75">{details.bannerDescription}</p>
          <Link to={`${base}/${details.path}`} className="mt-5 inline-flex items-center gap-3 text-xs font-semibold text-cream hover:gap-4">{details.action}<ArrowRight size={15} /></Link>
        </div>
      </section>
      <div className="mb-7 grid gap-4 sm:grid-cols-3">
        {details.cards.map(({ title, description, icon: Icon }) => (
          <Panel key={title} className="p-5"><div className="mb-5 flex items-center justify-between"><span className="grid size-10 place-items-center rounded-xl bg-sage text-green"><Icon size={20} strokeWidth={1.6} /></span><StatusBadge>Pending data</StatusBadge></div>
            <h2 className="text-sm font-semibold">{title}</h2><p className="mt-2 text-xs text-muted">{description}</p>
          </Panel>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel><div className="flex items-center justify-between border-b border-line px-6 py-5"><h2 className="text-sm font-semibold">Activity at a glance</h2><ChartNoAxesCombined size={18} className="text-muted" /></div>
          <EmptyState icon={ChartNoAxesCombined} title="Insights will grow with your activity" description="Charts will use actual database records once analytics is implemented. No example statistics are displayed in this foundation." />
        </Panel>
        <Panel className="p-6"><h2 className="mb-6 text-sm font-semibold">A thoughtfully connected workspace</h2>
          <div className="space-y-6">{[
            { icon: BookOpen, title: 'Knowledge, organized', text: 'A dedicated home for qualitative and quantitative research.' },
            { icon: ShieldCheck, title: 'The right access', text: 'Separate workspaces for students, admins, and super admins.' },
            { icon: Database, title: 'Grounded in real data', text: 'Database-backed accounts and sign-in history, with repository analytics coming next.' },
          ].map(({ icon: Icon, title, text }) => <div key={title} className="flex gap-3"><Icon size={18} className="mt-0.5 shrink-0 text-green" strokeWidth={1.6} /><div><h3 className="text-xs font-semibold">{title}</h3><p className="mt-1.5 text-xs leading-6 text-muted">{text}</p></div></div>)}</div>
        </Panel>
      </div>
      <div className="mt-6 flex items-start gap-2.5 text-xs leading-6 text-muted"><CircleHelp size={15} className="mt-1 shrink-0" /><p>Account authentication is connected. Research management and database-driven dashboard analytics are scheduled for the following development phases.</p></div>
    </>
  );
}
