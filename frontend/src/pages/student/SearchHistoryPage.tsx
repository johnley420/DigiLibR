import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../components/ui/EmptyState';
import { FormField } from '../../components/ui/FormField';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Pagination } from '../../components/research/Pagination';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { studentService } from '../../services/studentService';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import type { PaginatedData } from '../../types/api';
import type { HistoryRecordData } from '../../types/student';

export default function SearchHistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState<PaginatedData<HistoryRecordData> | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const debouncedQuery = useDebouncedValue(query, 400);
  const deferred = useDeferredValue(data);
  const params = useMemo(() => { const next = new URLSearchParams(searchParams); if (debouncedQuery) next.set('q', debouncedQuery); else next.delete('q'); return next; }, [searchParams, debouncedQuery]);
  useEffect(() => {
    const controller = new AbortController(); setLoading(true);
    studentService.history(params, controller.signal).then(setData).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [params]);
  useEffect(() => { const current = searchParams.get('q') ?? ''; if (current !== debouncedQuery) { const next = new URLSearchParams(searchParams); if (debouncedQuery) next.set('q', debouncedQuery); else next.delete('q'); next.set('page', '1'); setSearchParams(next, { replace: true }); } }, [debouncedQuery, searchParams, setSearchParams]);
  function setParam(key: string, value: string) { const next = new URLSearchParams(searchParams); if (value) next.set(key, value); else next.delete(key); next.set('page', '1'); setSearchParams(next); }
  const list = deferred ?? data;
  return <>
    <PageHeader eyebrow="Search History" title="Your research trail" description="Review searches, viewed documents, and downloads recorded for your account." />
    <Panel className="mb-6 p-4 md:p-5"><div className="grid gap-4 lg:grid-cols-5">
      <FormField label="Search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search history" icon={<Search size={17} />} />
      <div className="space-y-2"><label className="block text-sm font-semibold text-ink">Research Type</label><select className="field-input" value={searchParams.get('researchType') ?? ''} onChange={(event) => setParam('researchType', event.target.value)}><option value="">All types</option><option value="QUALITATIVE">Qualitative</option><option value="QUANTITATIVE">Quantitative</option></select></div>
      <FormField label="Date From" type="date" value={searchParams.get('dateFrom') ?? ''} onChange={(event) => setParam('dateFrom', event.target.value)} />
      <FormField label="Date To" type="date" value={searchParams.get('dateTo') ?? ''} onChange={(event) => setParam('dateTo', event.target.value)} />
      <FormField label="Grade/Year" value={searchParams.get('gradeLevel') ?? ''} onChange={(event) => setParam('gradeLevel', event.target.value)} placeholder="e.g. 12" />
    </div></Panel>
    {loading && !list ? <LoadingSkeleton className="h-96" /> : list && list.items.length ? <Panel className="divide-y divide-line">{list.items.map((item) => <article key={item.id} className="flex flex-wrap items-center justify-between gap-4 p-5"><div><div className="flex flex-wrap gap-2"><StatusBadge tone={item.source === 'SEARCH' ? 'warning' : 'success'}>{item.source}</StatusBadge>{item.researchType && <StatusBadge>{item.researchType}</StatusBadge>}</div><h2 className="mt-3 font-semibold text-ink">{item.title}</h2><p className="mt-1 text-xs text-muted">{new Date(item.occurredAt).toLocaleString()}{item.gradeLevel ? ` · Grade ${item.gradeLevel}` : ''}</p></div></article>)}<div className="p-5"><Pagination page={list.pagination.page} totalPages={list.pagination.totalPages} onPage={(page) => { const next = new URLSearchParams(searchParams); next.set('page', String(page)); setSearchParams(next); }} /></div></Panel> : <Panel><EmptyState title="No student activity has been recorded yet" description="Searches, views, and downloads will appear here once you start using the repository." /></Panel>}
  </>;
}
