import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Filter, Search } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { FormField } from '../../components/ui/FormField';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Pagination } from '../../components/research/Pagination';
import { ResearchCard } from '../../components/research/ResearchCard';
import { studentService } from '../../services/studentService';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import type { ResearchCardData } from '../../types/student';
import type { PaginatedData } from '../../types/api';

const sortOptions = [['newest', 'Newest'], ['oldest', 'Oldest'], ['title-az', 'Title A-Z'], ['title-za', 'Title Z-A'], ['most-viewed', 'Most Viewed'], ['most-downloaded', 'Most Downloaded']];

export default function ResearchBrowsePage() {
  const { type } = useParams();
  const researchType = type === 'quantitative' ? 'quantitative' : 'qualitative';
  const [searchParams, setSearchParams] = useSearchParams();
  const [options, setOptions] = useState<{ gradeLevels: string[] }>({ gradeLevels: [] });
  const [data, setData] = useState<PaginatedData<ResearchCardData> | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const debouncedQuery = useDebouncedValue(query, 400);
  const deferredData = useDeferredValue(data);

  const params = useMemo(() => {
    const next = new URLSearchParams(searchParams);
    if (debouncedQuery) next.set('q', debouncedQuery); else next.delete('q');
    return next;
  }, [searchParams, debouncedQuery]);

  useEffect(() => {
    const controller = new AbortController();
    studentService.researchOptions(controller.signal).then(setOptions).catch(() => setOptions({ gradeLevels: [] }));
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    studentService.researchList(researchType, params, controller.signal).then(setData).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [researchType, params]);
  useEffect(() => {
    const current = searchParams.get('q') ?? '';
    if (current !== debouncedQuery) { const next = new URLSearchParams(searchParams); if (debouncedQuery) next.set('q', debouncedQuery); else next.delete('q'); next.set('page', '1'); setSearchParams(next, { replace: true }); }
  }, [debouncedQuery, searchParams, setSearchParams]);
  function setParam(key: string, value: string) { const next = new URLSearchParams(searchParams); if (value) next.set(key, value); else next.delete(key); next.set('page', '1'); setSearchParams(next); }
  const list = deferredData ?? data;
  return <>
    <PageHeader eyebrow="Research Library" title={`${researchType === 'qualitative' ? 'Qualitative' : 'Quantitative'} Research`} description="Search by title or member name. Filters and searches are recorded in your history." />
    <Panel className="mb-6 p-4 md:p-5"><div className="grid gap-4 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]">
      <FormField label="Search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Title or member" icon={<Search size={17} />} />
      <FormField label="Publication From" type="date" value={searchParams.get('dateFrom') ?? ''} onChange={(event) => setParam('dateFrom', event.target.value)} />
      <FormField label="Publication To" type="date" value={searchParams.get('dateTo') ?? ''} onChange={(event) => setParam('dateTo', event.target.value)} />
      <div className="space-y-2"><label className="block text-sm font-semibold text-ink">Grade/Year</label><select className="field-input" value={searchParams.get('gradeLevel') ?? ''} onChange={(event) => setParam('gradeLevel', event.target.value)}><option value="">All grades</option>{options.gradeLevels.map((grade) => <option key={grade} value={grade}>Grade {grade}</option>)}</select></div>
      <div className="space-y-2"><label className="block text-sm font-semibold text-ink">Sort By</label><select className="field-input" value={searchParams.get('sort') ?? 'newest'} onChange={(event) => setParam('sort', event.target.value)}>{sortOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
    </div></Panel>
    {loading && !list ? <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <LoadingSkeleton key={index} className="h-80" />)}</div>
      : list && list.items.length ? <><div className="mb-4 flex items-center gap-2 text-xs text-muted"><Filter size={14} />Showing {list.pagination.totalItems} documents</div><div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{list.items.map((item) => <ResearchCard key={item.id} item={item} />)}</div><Pagination page={list.pagination.page} totalPages={list.pagination.totalPages} onPage={(page) => { const next = new URLSearchParams(searchParams); next.set('page', String(page)); setSearchParams(next); }} /></>
        : <Panel><EmptyState title="No research documents found" description="Try adjusting your search terms or filters. If the repository is still empty, an Admin will need to upload research first." /></Panel>}
  </>;
}
