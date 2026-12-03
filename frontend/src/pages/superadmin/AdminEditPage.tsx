import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { FormField } from '../../components/ui/FormField';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { getApiErrorMessage } from '../../services/api';
import { superadminService, type ManagedAdminData, type ManagedAdminFormValues } from '../../services/superadminService';

const blank: ManagedAdminFormValues = { fullName: '', email: '', password: '', contactNumber: '' };
const fromAdmin = (admin: ManagedAdminData): ManagedAdminFormValues => ({ fullName: admin.fullName, email: admin.email, password: '', contactNumber: admin.contactNumber ?? '' });

export default function AdminEditPage({ mode = 'edit' }: { mode?: 'create' | 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [admin, setAdmin] = useState<ManagedAdminData | null>(null);
  const [values, setValues] = useState(blank);
  const [loading, setLoading] = useState(mode === 'edit');
  const [submitting, setSubmitting] = useState(false);
  function update(key: keyof ManagedAdminFormValues, value: string) { setValues((current) => ({ ...current, [key]: value })); }
  useEffect(() => { if (mode === 'create' || !id) return; const controller = new AbortController(); superadminService.adminDetail(id, controller.signal).then((data) => { setAdmin(data); setValues(fromAdmin(data)); }).finally(() => { if (!controller.signal.aborted) setLoading(false); }); return () => controller.abort(); }, [id, mode]);
  async function submit(event: FormEvent) { event.preventDefault(); setSubmitting(true); try { const saved = mode === 'create' ? await superadminService.createAdmin(values) : await superadminService.updateAdmin(id!, { fullName: values.fullName, email: values.email, contactNumber: values.contactNumber }); toast.success(mode === 'create' ? 'Admin created.' : 'Admin updated.'); navigate(`/superadmin/admins/${saved.id}/edit`); } catch (error) { toast.error(getApiErrorMessage(error)); } finally { setSubmitting(false); } }
  if (loading) return <LoadingSkeleton className="h-96" />;
  return <><PageHeader eyebrow="Super Admin" title={mode === 'create' ? 'Create Admin' : values.fullName} description="Manage administrator identity and access." action={admin ? <StatusBadge tone={admin.status === 'ACTIVE' ? 'success' : 'warning'}>{admin.status}</StatusBadge> : undefined} /><Panel><form className="grid gap-5 p-5" onSubmit={submit}><FormField label="Full Name" value={values.fullName} onChange={(event) => update('fullName', event.target.value)} required /><FormField label="Email" type="email" value={values.email} onChange={(event) => update('email', event.target.value)} required />{mode === 'create' && <FormField label="Initial Password" type="password" value={values.password} onChange={(event) => update('password', event.target.value)} required />}<FormField label="Contact Number" value={values.contactNumber} onChange={(event) => update('contactNumber', event.target.value)} /><div className="flex flex-wrap justify-end gap-2"><Link to="/superadmin/admins" className="button button-secondary">Back</Link><button className="button button-primary" disabled={submitting}>{submitting ? 'Saving...' : mode === 'create' ? 'Create Admin' : 'Save Changes'}</button></div></form></Panel></>;
}
