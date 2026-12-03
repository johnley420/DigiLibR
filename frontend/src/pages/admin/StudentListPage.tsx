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
import { adminService } from '../../services/adminService';
import { getApiErrorMessage } from '../../services/api';
import type { AdminStudentData, StudentStatus } from '../../types/admin';

export default function StudentListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<AdminStudentData[]>([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, totalItems: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const params = useMemo(() => new URLSearchParams(searchParams), [searchParams]);
  const load = useCallback(async (signal?: AbortSignal) => { setLoading(true); const data = await adminService.studentList(params, signal); setItems(data.items); setPagination(data.pagination); setLoading(false); }, [params]);
  useEffect(() => { const controller = new AbortController(); load(controller.signal).catch(() => { if (!controller.signal.aborted) setLoading(false); }); return () => controller.abort(); }, [load]);
  function setParam(key: string, value: string) { const next = new URLSearchParams(searchParams); if (value) next.set(key, value); else next.delete(key); next.set('page', '1'); setSearchParams(next); }
  async function setStatus(id: string, status: StudentStatus) { try { await adminService.setStudentStatus(id, status); toast.success(status === 'ACTIVE' ? 'Student activated.' : 'Student suspended.'); await load(); } catch (error) { toast.error(getApiErrorMessage(error)); } }
  return <>
    <PageHeader eyebrow="Student Management" title="Students" description="Create and manage student repository access and account status." action={<Link to="/admin/students/create" className="button button-primary">Create Student</Link>} />
    <Panel className="mb-6 p-4 md:p-5"><div className="grid gap-4 md:grid-cols-2">
      <FormField label="Search" value={searchParams.get('q') ?? ''} onChange={(event) => setParam('q', event.target.value)} placeholder="Name or LRN" icon={<Search size={17} />} />
      <div className="space-y-2"><label className="block text-sm font-semibold text-ink">Status</label><select className="field-input" value={searchParams.get('status') ?? ''} onChange={(event) => setParam('status', event.target.value)}><option value="">All statuses</option><option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option></select></div>
    </div></Panel>
    {loading ? <LoadingSkeleton className="h-96" /> : items.length ? <Panel className="divide-y divide-line">{items.map((item) => <article key={item.id} className="grid gap-4 p-5 lg:grid-cols-[1fr_auto]">
      <div><div className="flex flex-wrap gap-2"><StatusBadge tone={item.status === 'ACTIVE' ? 'success' : 'warning'}>{item.status}</StatusBadge></div><h2 className="mt-3 text-lg font-semibold text-ink">{item.fullName}</h2><p className="mt-1 text-sm text-muted">LRN {item.lrn}</p></div>
      <div className="flex flex-wrap items-center gap-2 lg:justify-end"><Link to={`/admin/students/${item.id}/edit`} className="button button-secondary">Edit</Link><button className="button button-ghost" onClick={() => { void setStatus(item.id, item.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'); }}>{item.status === 'ACTIVE' ? 'Suspend' : 'Activate'}</button></div>
    </article>)}<div className="p-5"><Pagination page={pagination.page} totalPages={pagination.totalPages} onPage={(page) => { const next = new URLSearchParams(searchParams); next.set('page', String(page)); setSearchParams(next); }} /></div></Panel> : <Panel><EmptyState title="No students found" description="Create a student account or adjust your filters." /></Panel>}
  </>;
}
