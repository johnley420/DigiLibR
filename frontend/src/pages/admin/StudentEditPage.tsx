import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { FormField } from '../../components/ui/FormField';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { adminService } from '../../services/adminService';
import { getApiErrorMessage } from '../../services/api';
import type { AdminStudentData, AdminStudentFormValues } from '../../types/admin';

const blank: AdminStudentFormValues = { fullName: '', lrn: '' };
const fromStudent = (student: AdminStudentData): AdminStudentFormValues => ({ fullName: student.fullName, lrn: student.lrn });

export default function StudentEditPage({ mode = 'edit' }: { mode?: 'create' | 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState<AdminStudentData | null>(null);
  const [values, setValues] = useState(blank);
  const [loading, setLoading] = useState(mode === 'edit');
  const [submitting, setSubmitting] = useState(false);
  function update(key: keyof AdminStudentFormValues, value: string) { setValues((current) => ({ ...current, [key]: value })); }
  useEffect(() => { if (mode === 'create' || !id) return; const controller = new AbortController(); adminService.studentDetail(id, controller.signal).then((data) => { setStudent(data); setValues(fromStudent(data)); }).finally(() => { if (!controller.signal.aborted) setLoading(false); }); return () => controller.abort(); }, [id, mode]);
  async function submit(event: FormEvent) {
    event.preventDefault(); setSubmitting(true);
    try {
      const saved = mode === 'create' ? await adminService.createStudent(values) : await adminService.updateStudent(id!, values);
      toast.success(mode === 'create' ? 'Student created.' : 'Student updated.');
      navigate(`/admin/students/${saved.id}/edit`);
    } catch (error) { toast.error(getApiErrorMessage(error)); } finally { setSubmitting(false); }
  }
  if (loading) return <LoadingSkeleton className="h-96" />;
  return <>
    <PageHeader eyebrow="Student Management" title={mode === 'create' ? 'Create Student' : values.fullName} description="Manage the identity fields students use to sign in and filter repository activity." action={student ? <StatusBadge tone={student.status === 'ACTIVE' ? 'success' : 'warning'}>{student.status}</StatusBadge> : undefined} />
    <Panel><form className="grid gap-5 p-5" onSubmit={submit}>
      <FormField label="Full Name" value={values.fullName} onChange={(event) => update('fullName', event.target.value)} required />
      <FormField label="LRN" value={values.lrn} onChange={(event) => update('lrn', event.target.value)} inputMode="numeric" required />
      <div className="flex flex-wrap justify-end gap-2"><Link to="/admin/students" className="button button-secondary">Back</Link><button className="button button-primary" disabled={submitting}>{submitting ? 'Saving...' : mode === 'create' ? 'Create Student' : 'Save Changes'}</button></div>
    </form></Panel>
  </>;
}
