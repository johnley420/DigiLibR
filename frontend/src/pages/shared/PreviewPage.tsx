import { useParams } from 'react-router-dom';
import { WorkspaceLayout } from '../../layouts/WorkspaceLayout';
import { WorkspaceOverview } from '../../components/workspace/WorkspaceOverview';
import { navigation } from '../../router/navigation';
import { isRole } from '../../utils/roles';
import ModulePage from './ModulePage';
import ErrorPage from './ErrorPage';

// Registered only by import.meta.env.DEV. This renders layout fixtures, not API data.
export default function PreviewPage() {
  const { role, '*': section } = useParams();
  if (!isRole(role)) return <ErrorPage />;
  const item = navigation[role].find((entry) => entry.path === (section || 'dashboard'));
  if (!item) return <ErrorPage />;
  return <WorkspaceLayout role={role} preview>{item.path === 'dashboard'
    ? <WorkspaceOverview role={role} />
    : <ModulePage item={item} dashboardPath={`/preview/${role}/dashboard`} />}</WorkspaceLayout>;
}
