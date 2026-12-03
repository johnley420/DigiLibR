import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Search, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Pagination } from '../../components/research/Pagination';
import { EmptyState } from '../../components/ui/EmptyState';
import { FormField } from '../../components/ui/FormField';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { getApiErrorMessage } from '../../services/api';
import { superadminService, type AnnouncementData, type AnnouncementRecipient } from '../../services/superadminService';

function tone(status: AnnouncementData['status']) { return status === 'SENT' ? 'success' : status === 'FAILED' || status === 'PARTIAL' ? 'warning' : 'neutral'; }

export default function AnnouncementsPage() {
  const [items, setItems] = useState<AnnouncementData[]>([]);
  const [admins, setAdmins] = useState<AnnouncementRecipient[]>([]);
  const [recipientsLoading, setRecipientsLoading] = useState(true);
  const [recipientsError, setRecipientsError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, totalItems: 0, totalPages: 1 });
  const [filters, setFilters] = useState({ q: '', status: '', page: 1 });
  const [form, setForm] = useState({ audience: 'ALL_ACTIVE_ADMINS' as AnnouncementData['audience'], recipientAdminId: '', subject: '', message: '' });
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const params = useMemo(() => { const next = new URLSearchParams(); if (filters.q) next.set('q', filters.q); if (filters.status) next.set('status', filters.status); next.set('page', String(filters.page)); return next; }, [filters]);
  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const data = await superadminService.announcements(params, signal);
      if (!signal?.aborted) { setItems(data.items); setPagination(data.pagination); }
    } catch (error) { if (!signal?.aborted) toast.error(getApiErrorMessage(error)); }
    finally { if (!signal?.aborted) setLoading(false); }
  }, [params]);
  const loadRecipients = useCallback(async (signal?: AbortSignal) => {
    setRecipientsLoading(true);
    setRecipientsError(null);
    try {
      const data = await superadminService.announcementRecipients(signal);
      if (!signal?.aborted) setAdmins(data);
    } catch (error) { if (!signal?.aborted) setRecipientsError(getApiErrorMessage(error)); }
    finally { if (!signal?.aborted) setRecipientsLoading(false); }
  }, []);
  useEffect(() => { const controller = new AbortController(); void load(controller.signal); return () => controller.abort(); }, [load]);
  useEffect(() => { const controller = new AbortController(); void loadRecipients(controller.signal); return () => controller.abort(); }, [loadRecipients]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    try {
      const sent = await superadminService.sendAnnouncement({ audience: form.audience, recipientAdminId: form.audience === 'SPECIFIC_ADMIN' ? form.recipientAdminId : undefined, subject: form.subject, message: form.message });
      if (sent.failedCount) toast.error(`Announcement recorded, but ${sent.failedCount} email(s) failed. Check delivery history and SMTP settings.`);
      else toast.success(`Announcement sent to ${sent.sentCount} Admin(s).`);
      setForm({ audience: 'ALL_ACTIVE_ADMINS', recipientAdminId: '', subject: '', message: '' });
      await load();
    } catch (error) { toast.error(getApiErrorMessage(error)); }
    finally { setSending(false); }
  }

  return <>
    <PageHeader eyebrow="Phase 11" title="Announcements" description="Send announcements to active Admins and review email delivery history." />
    <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <Panel className="p-5"><form onSubmit={(event) => { void submit(event); }} className="space-y-4">
        <div><label className="block text-sm font-semibold text-ink" htmlFor="announcement-audience">Audience</label><select id="announcement-audience" className="field-input mt-2" value={form.audience} onChange={(event) => setForm((current) => ({ ...current, audience: event.target.value as AnnouncementData['audience'], recipientAdminId: '' }))}><option value="ALL_ACTIVE_ADMINS">All active Admins</option><option value="SPECIFIC_ADMIN">Specific Admin</option></select></div>
        {form.audience === 'SPECIFIC_ADMIN' && <div>
          <label className="block text-sm font-semibold text-ink" htmlFor="announcement-recipient">Admin Recipient</label>
          <select id="announcement-recipient" className="field-input mt-2" required disabled={recipientsLoading || !!recipientsError || !admins.length} value={form.recipientAdminId} onChange={(event) => setForm((current) => ({ ...current, recipientAdminId: event.target.value }))}>
            <option value="">{recipientsLoading ? 'Loading active Admins…' : recipientsError ? 'Unable to load Admins' : admins.length ? 'Choose an active Admin' : 'No active Admins available'}</option>
            {admins.map((admin) => <option key={admin.id} value={admin.id}>{admin.fullName} · {admin.email}</option>)}
          </select>
          {recipientsError && <p role="alert" className="mt-2 text-xs text-danger">{recipientsError} <button type="button" className="underline" onClick={() => { void loadRecipients(); }}>Retry</button></p>}
        </div>}
        <FormField label="Subject" required maxLength={255} value={form.subject} onChange={(event) => setForm((current) => ({ ...current, subject: event.target.value }))} placeholder="Announcement subject" />
        <div><label className="block text-sm font-semibold text-ink" htmlFor="announcement-message">Message</label><textarea id="announcement-message" className="field-input mt-2 min-h-48" required value={form.message} onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))} placeholder="Write the announcement body." /></div>
        <button className="button button-primary w-full" disabled={sending || !form.subject.trim() || !form.message.trim() || (form.audience === 'SPECIFIC_ADMIN' && !form.recipientAdminId)}><Send size={17} />{sending ? 'Sending...' : 'Send Announcement'}</button>
      </form></Panel>
      <section aria-label="Announcement history">
        <Panel className="mb-4 p-4"><div className="grid gap-4 md:grid-cols-2">
          <FormField label="Search History" value={filters.q} onChange={(event) => setFilters((current) => ({ ...current, q: event.target.value, page: 1 }))} placeholder="Subject, message, sender" icon={<Search size={17} />} />
          <div><label className="block text-sm font-semibold text-ink" htmlFor="announcement-status">Status</label><select id="announcement-status" className="field-input mt-2" value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value, page: 1 }))}><option value="">All statuses</option><option value="SENT">Sent</option><option value="PARTIAL">Partial</option><option value="FAILED">Failed</option><option value="SENDING">Sending</option><option value="QUEUED">Queued</option></select></div>
        </div></Panel>
        {loading ? <LoadingSkeleton className="h-96" /> : items.length ? <Panel className="divide-y divide-line">
          {items.map((item) => <article key={item.id} className="p-5"><div className="flex flex-wrap gap-2"><StatusBadge tone={tone(item.status)}>{item.status}</StatusBadge><StatusBadge>{item.audience === 'ALL_ACTIVE_ADMINS' ? 'All Admins' : 'Individual'}</StatusBadge></div><h2 className="mt-3 font-semibold text-ink">{item.subject}</h2><p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-muted">{item.message}</p><p className="mt-3 text-xs text-muted">{item.senderName} · {new Date(item.createdAt).toLocaleString()} · {item.sentCount} sent · {item.failedCount} failed · {item.totalRecipients} recipient(s)</p>{item.logs?.length ? <div className="mt-3 rounded-xl bg-stone-50 p-3 text-xs text-muted">{item.logs.map((log) => <p key={log.id}>{log.recipientEmail}: {log.status}{log.lastError ? ` · ${log.lastError}` : ''}</p>)}</div> : null}</article>)}
          <div className="p-5"><Pagination page={pagination.page} totalPages={pagination.totalPages} onPage={(page) => setFilters((current) => ({ ...current, page }))} /></div>
        </Panel> : <Panel><EmptyState title="No announcements found" description="Send an announcement or adjust your filters to see delivery history." /></Panel>}
      </section>
    </div>
  </>;
}
