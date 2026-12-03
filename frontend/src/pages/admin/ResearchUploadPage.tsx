import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { MemberFields } from '../../components/research/MemberFields';
import { FormField } from '../../components/ui/FormField';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { adminService } from '../../services/adminService';
import { getApiErrorMessage } from '../../services/api';
import type { AdminResearchFormValues } from '../../types/admin';
import { MAX_PDF_SIZE_MB, pdfSizeError } from '../../utils/pdfUpload';

const initialValues: AdminResearchFormValues = { title: '', researchType: 'QUALITATIVE', adviser: '', gradeLevel: '', academicYear: '', datePublished: '', pageCount: '', members: [''] };

export default function ResearchUploadPage() {
  const navigate = useNavigate();
  const [values, setValues] = useState(initialValues);
  const [pdf, setPdf] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  function update(key: keyof AdminResearchFormValues, value: string) { setValues((current) => ({ ...current, [key]: value })); }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!pdf) { toast.error('Upload a PDF file.'); return; }
    const sizeError = pdfSizeError(pdf);
    if (sizeError) { toast.error(sizeError); return; }
    setSubmitting(true);
    try { const created = await adminService.createResearch(values, pdf); toast.success('Research uploaded.'); navigate(`/admin/research/${created.id}/edit`); }
    catch (error) { toast.error(getApiErrorMessage(error)); }
    finally { setSubmitting(false); }
  }
  return <>
    <PageHeader eyebrow="Upload Research" title="Add research to the repository" description="Upload a private PDF and enter the metadata students will use for search and discovery." />
    <Panel><form className="grid gap-5 p-5" onSubmit={submit}>
      <FormField label="Title" value={values.title} onChange={(event) => update('title', event.target.value)} required />
      <div className="grid gap-5 md:grid-cols-3"><div className="space-y-2"><label className="block text-sm font-semibold text-ink">Research Type</label><select className="field-input" value={values.researchType} onChange={(event) => update('researchType', event.target.value)}><option value="QUALITATIVE">Qualitative</option><option value="QUANTITATIVE">Quantitative</option></select></div><FormField label="Grade/Year" value={values.gradeLevel} onChange={(event) => update('gradeLevel', event.target.value)} required /><FormField label="Date Published" type="date" value={values.datePublished} onChange={(event) => update('datePublished', event.target.value)} required /></div>
      <div className="grid gap-5 md:grid-cols-2"><FormField label="Academic Year" value={values.academicYear} onChange={(event) => update('academicYear', event.target.value)} placeholder="2026-2027" /><FormField label="Page Count" type="number" min="1" value={values.pageCount} onChange={(event) => update('pageCount', event.target.value)} /></div>
      <FormField label="Adviser" value={values.adviser} onChange={(event) => update('adviser', event.target.value)} />
      <MemberFields members={values.members} onChange={(members) => setValues((current) => ({ ...current, members }))} />
      <div className="space-y-2"><label className="block text-sm font-semibold text-ink" htmlFor="research-pdf">PDF File (up to {MAX_PDF_SIZE_MB} MB)</label><input id="research-pdf" className="field-input" type="file" accept="application/pdf,.pdf" onChange={(event) => { const selected = event.target.files?.[0] ?? null; const error = selected && pdfSizeError(selected); if (error) { toast.error(error); event.target.value = ''; setPdf(null); } else setPdf(selected); }} required /></div>
      <div className="flex justify-end"><button className="button button-primary" disabled={submitting}>{submitting ? 'Uploading...' : 'Upload Research'}</button></div>
    </form></Panel>
  </>;
}
