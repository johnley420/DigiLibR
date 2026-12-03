import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import { Pagination } from '../../components/research/Pagination';
import { EmptyState } from '../../components/ui/EmptyState';
import { FormField } from '../../components/ui/FormField';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { getApiErrorMessage } from '../../services/api';
import { superadminService, type AdminStatus, type ManagedAdminData } from '../../services/superadminService';

export default function AdminListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<ManagedAdminData[]>([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, totalItems: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const params = useMemo(() => new URLSearchParams(searchParams), [searchParams]);
  const load = useCallback(async (signal?: AbortSignal) => { setLoading(true); const data = await superadminService.adminList(params, signal); setItems(data.items); setPagination(data.pagination); setLoading(false); }, [params]);
  useEffect(() => { const controller = new AbortController(); load(controller.signal).catch(() => { if (!controller.signal.aborted) setLoading(false); }); return () => controller.abort(); }, [load]);
  function setParam(key: string, value: string) { const next = new URLSearchParams(searchParams); if (value) next.set(key, value); else next.delete(key); next.set('page', '1'); setSearchParams(next); }
  async function setStatus(id: string, status: AdminStatus) { try { await superadminService.setAdminStatus(id, status); toast.success(`Admin set to ${status}.`); await load(); } catch (error) { toast.error(getApiErrorMessage(error)); } }
  return <>
    <PageHeader eyebrow="Super Admin" title="Admin Management" description="Create and manage administrator profiles and account access." action={<Link to="/superadmin/admins/create" className="button button-primary">Create Admin</Link>} />
    <Panel className="mb-6 p-4 md:p-5"><div className="grid gap-4 md:grid-cols-2"><FormField label="Search" value={searchParams.get('q') ?? ''} onChange={(event) => setParam('q', event.target.value)} placeholder="Name, email, or contact" icon={<Search size={17} />} /><div className="space-y-2"><label className="block text-sm font-semibold text-ink">Status</label><select className="field-input" value={searchParams.get('status') ?? ''} onChange={(event) => setParam('status', event.target.value)}><option value="">All statuses</option><option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option><option value="TERMINATED">Terminated</option></select></div></div></Panel>
    {loading ? <LoadingSkeleton className="h-96" /> : items.length ? <Panel className="divide-y divide-line">{items.map((item) => <article key={item.id} className="grid gap-4 p-5 lg:grid-cols-[1fr_auto]"><div><StatusBadge tone={item.status === 'ACTIVE' ? 'success' : 'warning'}>{item.status}</StatusBadge><h2 className="mt-3 text-lg font-semibold text-ink">{item.fullName}</h2><p className="mt-1 text-sm text-muted">{item.email}{item.contactNumber ? ` · ${item.contactNumber}` : ''}</p></div><div className="flex flex-wrap items-center gap-2 lg:justify-end"><Link to={`/superadmin/admins/${item.id}/edit`} className="button button-secondary">Edit</Link><button className="button button-ghost" onClick={() => { void setStatus(item.id, item.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'); }}>{item.status === 'ACTIVE' ? 'Suspend' : 'Activate'}</button><button className="button button-danger" onClick={() => { void setStatus(item.id, 'TERMINATED'); }}>Terminate</button></div></article>)}<div className="p-5"><Pagination page={pagination.page} totalPages={pagination.totalPages} onPage={(page) => { const next = new URLSearchParams(searchParams); next.set('page', String(page)); setSearchParams(next); }} /></div></Panel> : <Panel><EmptyState title="No admins found" description="Create an Admin account or adjust your filters." /></Panel>}
  </>;
}
