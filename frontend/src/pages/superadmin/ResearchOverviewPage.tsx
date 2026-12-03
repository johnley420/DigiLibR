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
import { superadminService } from '../../services/superadminService';
import type { AdminResearchData } from '../../types/admin';

export default function ResearchOverviewPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<AdminResearchData[]>([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, totalItems: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const params = useMemo(() => { const next = new URLSearchParams(searchParams); if (!next.get('status')) next.set('status', 'ACTIVE'); return next; }, [searchParams]);
  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    const data = await superadminService.researchOverview(params, signal);
    setItems(data.items);
    setPagination(data.pagination);
    setLoading(false);
  }, [params]);
  useEffect(() => { const controller = new AbortController(); load(controller.signal).catch(() => { if (!controller.signal.aborted) setLoading(false); }); return () => controller.abort(); }, [load]);
  function setParam(key: string, value: string) { const next = new URLSearchParams(searchParams); if (value) next.set(key, value); else next.delete(key); next.set('page', '1'); setSearchParams(next); }
  return <><PageHeader eyebrow="Super Admin" title="Research Overview" description="Monitor research uploads, ownership, views, and downloads across the repository." />
    <Panel className="mb-6 p-4 md:p-5"><div className="grid gap-4 md:grid-cols-3"><FormField label="Search" value={searchParams.get('q') ?? ''} onChange={(event) => setParam('q', event.target.value)} placeholder="Title or member" icon={<Search size={17} />} /><div className="space-y-2"><label className="block text-sm font-semibold text-ink">Status</label><select className="field-input" value={params.get('status') ?? 'ACTIVE'} onChange={(event) => setParam('status', event.target.value)}><option value="ACTIVE">Active</option><option value="ARCHIVED">Archived</option></select></div><div className="space-y-2"><label className="block text-sm font-semibold text-ink">Research Type</label><select className="field-input" value={searchParams.get('researchType') ?? ''} onChange={(event) => setParam('researchType', event.target.value)}><option value="">All types</option><option value="QUALITATIVE">Qualitative</option><option value="QUANTITATIVE">Quantitative</option></select></div></div></Panel>
    {loading ? <LoadingSkeleton className="h-96" /> : items.length ? <Panel className="divide-y divide-line">{items.map((item) => <article key={item.id} className="p-5"><div className="flex flex-wrap gap-2"><StatusBadge tone={item.status === 'ACTIVE' ? 'success' : 'warning'}>{item.status}</StatusBadge><StatusBadge>{item.researchType}</StatusBadge></div><h2 className="mt-3 text-lg font-semibold text-ink">{item.title}</h2><p className="mt-1 text-sm text-muted">Uploaded by {item.uploadedByAdminName} · Grade {item.gradeLevel} · {item.viewCount} views · {item.downloadCount} downloads</p></article>)}<div className="p-5"><Pagination page={pagination.page} totalPages={pagination.totalPages} onPage={(page) => { const next = new URLSearchParams(searchParams); next.set('page', String(page)); setSearchParams(next); }} /></div></Panel> : <Panel><EmptyState title="No research found" description="Upload records will appear here once Admins add research." /></Panel>}
  </>;
}
