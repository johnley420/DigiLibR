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
import { superadminService, type AdminAuditLogData } from '../../services/superadminService';

export default function AdminLogsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<AdminAuditLogData[]>([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, totalItems: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const params = useMemo(() => new URLSearchParams(searchParams), [searchParams]);
  const load = useCallback(async (signal?: AbortSignal) => { setLoading(true); const data = await superadminService.adminLogs(params, signal); setItems(data.items); setPagination(data.pagination); setLoading(false); }, [params]);
  useEffect(() => { const controller = new AbortController(); load(controller.signal).catch(() => { if (!controller.signal.aborted) setLoading(false); }); return () => controller.abort(); }, [load]);
  function setParam(key: string, value: string) { const next = new URLSearchParams(searchParams); if (value) next.set(key, value); else next.delete(key); next.set('page', '1'); setSearchParams(next); }
  return <>
    <PageHeader eyebrow="Accountability" title="Admin Activity Logs" description="Review persistent administrative actions, actors, targets, timestamps, and request context." />
    <Panel className="mb-6 p-4 md:p-5"><div className="grid gap-4 lg:grid-cols-5">
      <FormField label="Search" value={searchParams.get('q') ?? ''} onChange={(event) => setParam('q', event.target.value)} placeholder="Actor, action, target" icon={<Search size={17} />} />
      <div className="space-y-2"><label className="block text-sm font-semibold text-ink">Actor Role</label><select className="field-input" value={searchParams.get('actorRole') ?? ''} onChange={(event) => setParam('actorRole', event.target.value)}><option value="">All roles</option><option value="ADMIN">Admin</option><option value="SUPERADMIN">Super Admin</option></select></div>
      <FormField label="Action" value={searchParams.get('action') ?? ''} onChange={(event) => setParam('action', event.target.value.toUpperCase())} placeholder="RESEARCH_UPLOAD" />
      <FormField label="Date From" type="date" value={searchParams.get('dateFrom') ?? ''} onChange={(event) => setParam('dateFrom', event.target.value)} />
      <FormField label="Date To" type="date" value={searchParams.get('dateTo') ?? ''} onChange={(event) => setParam('dateTo', event.target.value)} />
    </div></Panel>
    {loading ? <LoadingSkeleton className="h-96" /> : items.length ? <Panel className="divide-y divide-line">{items.map((item) => <article key={item.id} className="p-5"><div className="flex flex-wrap gap-2"><StatusBadge tone={item.actorRole === 'SUPERADMIN' ? 'warning' : 'success'}>{item.actorRole}</StatusBadge><StatusBadge>{item.action}</StatusBadge><StatusBadge>{item.targetType}</StatusBadge></div><h2 className="mt-3 font-semibold text-ink">{item.description}</h2><p className="mt-1 text-sm text-muted">{item.adminName}{item.targetLabel ? ` · ${item.targetLabel}` : ''} · {new Date(item.createdAt).toLocaleString()}</p><p className="mt-1 text-xs text-muted">Log ID {item.id}{item.ipAddress ? ` · ${item.ipAddress}` : ''}</p></article>)}<div className="p-5"><Pagination page={pagination.page} totalPages={pagination.totalPages} onPage={(page) => { const next = new URLSearchParams(searchParams); next.set('page', String(page)); setSearchParams(next); }} /></div></Panel> : <Panel><EmptyState title="No admin activity logs found" description="Try adjusting filters or perform an administrative action first." /></Panel>}
  </>;
}
