import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { MemberFields } from '../../components/research/MemberFields';
import { FormField } from '../../components/ui/FormField';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { adminService } from '../../services/adminService';
import { getApiErrorMessage } from '../../services/api';
import type { AdminResearchData, AdminResearchFormValues } from '../../types/admin';
import { MAX_PDF_SIZE_MB, pdfSizeError } from '../../utils/pdfUpload';

function valuesFromResearch(item: AdminResearchData): AdminResearchFormValues {
  return { title: item.title, researchType: item.researchType, adviser: item.adviser ?? '', gradeLevel: item.gradeLevel, academicYear: item.academicYear ?? '', datePublished: item.datePublished.slice(0, 10), pageCount: item.pageCount ? String(item.pageCount) : '', members: item.members.length ? item.members : [''] };
}

export default function ResearchEditPage() {
  const { id } = useParams();
  const [item, setItem] = useState<AdminResearchData | null>(null);
  const [values, setValues] = useState<AdminResearchFormValues | null>(null);
  const [pdf, setPdf] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  function update(key: keyof AdminResearchFormValues, value: string) { setValues((current) => current ? { ...current, [key]: value } : current); }
  useEffect(() => { const controller = new AbortController(); if (!id) return; adminService.researchDetail(id, controller.signal).then((data) => { setItem(data); setValues(valuesFromResearch(data)); }).finally(() => { if (!controller.signal.aborted) setLoading(false); }); return () => controller.abort(); }, [id]);
  async function submit(event: FormEvent) { event.preventDefault(); if (!id || !values) return; setSubmitting(true); try { const updated = await adminService.updateResearch(id, values); setItem(updated); setValues(valuesFromResearch(updated)); toast.success('Research updated.'); } catch (error) { toast.error(getApiErrorMessage(error)); } finally { setSubmitting(false); } }
  async function replacePdf() { if (!id || !pdf) return; const sizeError = pdfSizeError(pdf); if (sizeError) { toast.error(sizeError); return; } setSubmitting(true); try { const updated = await adminService.replacePdf(id, pdf); setItem(updated); setPdf(null); toast.success('PDF replaced.'); } catch (error) { toast.error(getApiErrorMessage(error)); } finally { setSubmitting(false); } }
  if (loading || !values || !item) return <LoadingSkeleton className="h-96" />;
  return <>
    <PageHeader eyebrow="Edit Research" title={item.title} description="Update metadata, members, and PDF storage for this repository record." action={<StatusBadge tone={item.status === 'ACTIVE' ? 'success' : 'warning'}>{item.status}</StatusBadge>} />
    <Panel className="mb-6"><form className="grid gap-5 p-5" onSubmit={submit}>
      <FormField label="Title" value={values.title} onChange={(event) => update('title', event.target.value)} required />
      <div className="grid gap-5 md:grid-cols-3"><div className="space-y-2"><label className="block text-sm font-semibold text-ink">Research Type</label><select className="field-input" value={values.researchType} onChange={(event) => update('researchType', event.target.value)}><option value="QUALITATIVE">Qualitative</option><option value="QUANTITATIVE">Quantitative</option></select></div><FormField label="Grade/Year" value={values.gradeLevel} onChange={(event) => update('gradeLevel', event.target.value)} required /><FormField label="Date Published" type="date" value={values.datePublished} onChange={(event) => update('datePublished', event.target.value)} required /></div>
      <div className="grid gap-5 md:grid-cols-2"><FormField label="Academic Year" value={values.academicYear} onChange={(event) => update('academicYear', event.target.value)} /><FormField label="Page Count" type="number" min="1" value={values.pageCount} onChange={(event) => update('pageCount', event.target.value)} /></div>
      <FormField label="Adviser" value={values.adviser} onChange={(event) => update('adviser', event.target.value)} />
      <MemberFields members={values.members} onChange={(members) => setValues((current) => current ? { ...current, members } : current)} />
      <div className="flex flex-wrap justify-end gap-2"><Link to={item.status === 'ACTIVE' ? '/admin/research' : '/admin/research/archived'} className="button button-secondary">Back</Link><button className="button button-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button></div>
    </form></Panel>
    <Panel className="p-5"><h2 className="font-semibold text-ink">Replace PDF</h2><p className="mt-1 text-sm text-muted">Current file: {item.originalFilename} ({Math.round(item.pdfSizeBytes / 1024)} KB). Maximum replacement size: {MAX_PDF_SIZE_MB} MB.</p><div className="mt-4 flex flex-wrap gap-3"><input className="field-input max-w-md" type="file" accept="application/pdf,.pdf" aria-label="Replacement PDF" onChange={(event) => { const selected = event.target.files?.[0] ?? null; const error = selected && pdfSizeError(selected); if (error) { toast.error(error); event.target.value = ''; setPdf(null); } else setPdf(selected); }} /><button className="button button-primary" disabled={!pdf || submitting} onClick={replacePdf}>Replace PDF</button></div></Panel>
  </>;
}
