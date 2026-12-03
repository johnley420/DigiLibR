import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { StatusBadge } from '../../components/ui/StatusBadge';
import type { NavigationItem } from '../../router/navigation';

export default function ModulePage({ item, dashboardPath }: { item: NavigationItem; dashboardPath: string }) {
  return (
    <>
      <PageHeader eyebrow="Your workspace" title={item.label} description={item.description} action={<StatusBadge tone="warning">Planned · Phase {item.phase}</StatusBadge>} />
      <Panel><EmptyState icon={item.icon} title="A place for what comes next" description={`The ${item.label.toLowerCase()} module is prepared in the route structure. Its database-connected workflow will be implemented in Phase ${item.phase}.`}
        action={<Link to={dashboardPath} className="button button-secondary"><ArrowLeft size={15} />Back to dashboard</Link>} /></Panel>
    </>
  );
}
