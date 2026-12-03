import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Archive, RotateCcw, Search, Trash2 } from 'lucide-react';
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
import type { AdminResearchData, ResearchStatus } from '../../types/admin';

export default function ResearchListPage({ status = 'ACTIVE' }: { status?: ResearchStatus }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<AdminResearchData[]>([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, totalItems: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const params = useMemo(() => { const next = new URLSearchParams(searchParams); next.set('status', status); return next; }, [searchParams, status]);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    const data = await adminService.researchList(params, signal);
    setItems(data.items); setPagination(data.pagination); setLoading(false);
  }, [params]);

  useEffect(() => { const controller = new AbortController(); load(controller.signal).catch(() => { if (!controller.signal.aborted) setLoading(false); }); return () => controller.abort(); }, [load]);

  function setParam(key: string, value: string) { const next = new URLSearchParams(searchParams); if (value) next.set(key, value); else next.delete(key); next.set('page', '1'); setSearchParams(next); }

  async function mutate(action: () => Promise<unknown>, message: string) {
    try { await action(); toast.success(message); await load(); } catch (error) { toast.error(getApiErrorMessage(error)); }
  }

  return <>
    <PageHeader eyebrow="Research Management" title={status === 'ACTIVE' ? 'Research Library' : 'Archived Research'} description={status === 'ACTIVE' ? 'Review, edit, replace PDFs, and archive active research.' : 'Restore archived research or permanently delete records.'} action={status === 'ACTIVE' ? <Link to="/admin/research/upload" className="button button-primary">Upload Research</Link> : undefined} />
    <Panel className="mb-6 p-4 md:p-5"><div className="grid gap-4 md:grid-cols-[1fr_220px]">
      <FormField label="Search" value={searchParams.get('q') ?? ''} onChange={(event) => setParam('q', event.target.value)} placeholder="Title or member" icon={<Search size={17} />} />
      <div className="space-y-2"><label className="block text-sm font-semibold text-ink">Research Type</label><select className="field-input" value={searchParams.get('researchType') ?? ''} onChange={(event) => setParam('researchType', event.target.value)}><option value="">All types</option><option value="QUALITATIVE">Qualitative</option><option value="QUANTITATIVE">Quantitative</option></select></div>
    </div></Panel>
    {loading ? <LoadingSkeleton className="h-96" /> : items.length ? <Panel className="divide-y divide-line">{items.map((item) => <article key={item.id} className="grid gap-4 p-5 lg:grid-cols-[1fr_auto]">
      <div><div className="flex flex-wrap gap-2"><StatusBadge tone={item.status === 'ACTIVE' ? 'success' : 'warning'}>{item.status}</StatusBadge><StatusBadge>{item.researchType}</StatusBadge></div><h2 className="mt-3 text-lg font-semibold text-ink">{item.title}</h2><p className="mt-1 text-sm text-muted">{item.members.join(', ') || 'Members not listed'}</p><p className="mt-2 text-xs text-muted">Grade {item.gradeLevel} · {new Date(item.datePublished).toLocaleDateString()} · {item.viewCount} views · {item.downloadCount} downloads</p></div>
      <div className="flex flex-wrap items-center gap-2 lg:justify-end"><Link to={`/admin/research/${item.id}/edit`} className="button button-secondary">Edit</Link>{status === 'ACTIVE' ? <button className="button button-ghost" onClick={() => mutate(() => adminService.archiveResearch(item.id), 'Research archived.')}><Archive size={15} />Archive</button> : <><button className="button button-secondary" onClick={() => mutate(() => adminService.restoreResearch(item.id), 'Research restored.')}><RotateCcw size={15} />Restore</button><button className="button button-danger" onClick={() => { if (window.confirm('Permanently delete this archived research?')) void mutate(() => adminService.deleteResearch(item.id), 'Research permanently deleted.'); }}><Trash2 size={15} />Delete</button></>}</div>
    </article>)}<div className="p-5"><Pagination page={pagination.page} totalPages={pagination.totalPages} onPage={(page) => { const next = new URLSearchParams(searchParams); next.set('page', String(page)); setSearchParams(next); }} /></div></Panel> : <Panel><EmptyState title={status === 'ACTIVE' ? 'No active research found' : 'No archived research found'} description="Use upload and filters to build or narrow the repository." /></Panel>}
  </>;
}
