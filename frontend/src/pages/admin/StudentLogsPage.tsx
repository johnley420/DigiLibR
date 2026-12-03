import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Pagination } from '../../components/research/Pagination';
import { EmptyState } from '../../components/ui/EmptyState';
import { FormField } from '../../components/ui/FormField';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { adminService } from '../../services/adminService';
import type { StudentActivityLogData } from '../../types/admin';

export default function StudentLogsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<StudentActivityLogData[]>([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, totalItems: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const params = useMemo(() => new URLSearchParams(searchParams), [searchParams]);
  const load = useCallback(async (signal?: AbortSignal) => { setLoading(true); const data = await adminService.studentLogs(params, signal); setItems(data.items); setPagination(data.pagination); setLoading(false); }, [params]);
  useEffect(() => { const controller = new AbortController(); load(controller.signal).catch(() => { if (!controller.signal.aborted) setLoading(false); }); return () => controller.abort(); }, [load]);
  function setParam(key: string, value: string) { const next = new URLSearchParams(searchParams); if (value) next.set(key, value); else next.delete(key); next.set('page', '1'); setSearchParams(next); }
  return <>
    <PageHeader eyebrow="Student Logs" title="Student activity logs" description="Review student logins, searches, research views, downloads, and other tracked activity." />
    <Panel className="mb-6 p-4 md:p-5"><div className="grid gap-4 lg:grid-cols-4">
      <FormField label="Search" value={searchParams.get('q') ?? ''} onChange={(event) => setParam('q', event.target.value)} placeholder="Student, action, or research" icon={<Search size={17} />} />
      <FormField label="Action" value={searchParams.get('action') ?? ''} onChange={(event) => setParam('action', event.target.value.toUpperCase())} placeholder="RESEARCH_VIEW" />
      <FormField label="Date From" type="date" value={searchParams.get('dateFrom') ?? ''} onChange={(event) => setParam('dateFrom', event.target.value)} />
      <FormField label="Date To" type="date" value={searchParams.get('dateTo') ?? ''} onChange={(event) => setParam('dateTo', event.target.value)} />
    </div></Panel>
    {loading ? <LoadingSkeleton className="h-96" /> : items.length ? <Panel className="divide-y divide-line">{items.map((item) => <article key={item.id} className="p-5"><div className="flex flex-wrap gap-2"><StatusBadge tone="warning">{item.action}</StatusBadge>{item.researchType && <StatusBadge>{item.researchType}</StatusBadge>}</div><h2 className="mt-3 font-semibold text-ink">{item.studentName}</h2><p className="mt-1 text-sm text-muted">{item.researchTitle ?? 'No research document'} · {new Date(item.createdAt).toLocaleString()}</p><p className="mt-1 text-xs text-muted">Student ID {item.studentId}{item.ipAddress ? ` · ${item.ipAddress}` : ''}</p></article>)}<div className="p-5"><Pagination page={pagination.page} totalPages={pagination.totalPages} onPage={(page) => { const next = new URLSearchParams(searchParams); next.set('page', String(page)); setSearchParams(next); }} /></div></Panel> : <Panel><EmptyState title="No student logs found" description="Student activity will appear here once accounts start using the repository." /></Panel>}
  </>;
}
