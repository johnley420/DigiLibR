import { ShieldCheck, UserRound } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { roleLabels } from '../../utils/roles';

export default function ProfilePage() {
  const { user } = useAuth();
  if (!user) return null;
  return <>
    <PageHeader eyebrow="Your account" title="Profile" description="Your verified account and current sign-in session." />
    <Panel className="max-w-2xl p-6 md:p-8">
      <div className="flex items-center gap-4"><span className="grid size-16 place-items-center rounded-2xl bg-sage text-green"><UserRound size={30} strokeWidth={1.5} /></span>
        <div><h2 className="text-xl font-semibold">{user.fullName}</h2><div className="mt-2"><StatusBadge tone="success">{roleLabels[user.role]}</StatusBadge></div></div>
      </div>
      <dl className="mt-7 grid gap-6 border-t border-line pt-6 text-sm sm:grid-cols-2">
        <div><dt className="text-xs text-muted">Account ID</dt><dd className="mt-2 font-medium">{user.id}</dd></div>
        <div><dt className="text-xs text-muted">Session status</dt><dd className="mt-2 font-medium">Active</dd></div>
      </dl>
      <p className="mt-7 flex items-start gap-2 rounded-xl bg-sage p-4 text-xs leading-6 text-green"><ShieldCheck size={17} className="mt-0.5 shrink-0" />Your account permissions and status are checked on the server. Contact your school administrator to update your account details.</p>
    </Panel>
  </>;
}
