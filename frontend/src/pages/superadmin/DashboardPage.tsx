import { useEffect, useState } from 'react';
import { ArrowDownToLine, BookOpen, Eye, Megaphone, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { PageHeader } from '../../components/ui/PageHeader';
import { ChartPanel, EngagementChart, PointBarChart, PointPieChart, StatCard, TopResearchList } from '../../components/dashboard/AnalyticsDashboard';
import { superadminService } from '../../services/superadminService';
import type { SuperadminDashboardData } from '../../types/dashboard';

export default function SuperAdminDashboardPage() {
  const [data, setData] = useState<SuperadminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { const controller = new AbortController(); superadminService.dashboard(controller.signal).then(setData).finally(() => { if (!controller.signal.aborted) setLoading(false); }); return () => controller.abort(); }, []);
  if (loading) return <div className="space-y-6" role="status" aria-label="Loading Super Admin dashboard"><LoadingSkeleton className="h-28" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><LoadingSkeleton className="h-28" /><LoadingSkeleton className="h-28" /><LoadingSkeleton className="h-28" /><LoadingSkeleton className="h-28" /></div><LoadingSkeleton className="h-96" /><span className="sr-only">Loading Super Admin dashboard analytics.</span></div>;
  const summary = data?.summary ?? { activeResearch: 0, archivedResearch: 0, activeStudents: 0, activeAdmins: 0, totalViews: 0, totalDownloads: 0, announcements: 0 };
  return <>
    <PageHeader eyebrow="Super Admin Dashboard" title="Institution-wide repository analytics" description="Live counts and engagement trends across Admins, students, research documents, and announcements." action={<Link to="/superadmin/announcements"><Button>Send announcement</Button></Link>} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard title="Active Research" value={summary.activeResearch} icon={BookOpen} />
      <StatCard title="Active Students" value={summary.activeStudents} icon={Users} />
      <StatCard title="Active Admins" value={summary.activeAdmins} icon={ShieldCheck} />
      <StatCard title="Announcements" value={summary.announcements} icon={Megaphone} />
      <StatCard title="Archived Research" value={summary.archivedResearch} icon={BookOpen} />
      <StatCard title="Research Views" value={summary.totalViews} icon={Eye} />
      <StatCard title="Downloads" value={summary.totalDownloads} icon={ArrowDownToLine} />
    </div>
    <div className="mt-6 grid gap-6 xl:grid-cols-2">
      <ChartPanel title="30-day repository engagement" description="Views and downloads across all research." empty={(data?.engagement.length ?? 0) === 0}><EngagementChart data={data?.engagement ?? []} /></ChartPanel>
      <ChartPanel title="Monthly uploads" description="All research uploaded over the last year." empty={(data?.uploadsByMonth.length ?? 0) === 0}><PointBarChart data={data?.uploadsByMonth ?? []} /></ChartPanel>
      <ChartPanel title="Research by type" empty={(data?.researchByType.length ?? 0) === 0}><PointPieChart data={data?.researchByType ?? []} /></ChartPanel>
      <ChartPanel title="Student status" empty={(data?.studentStatus.length ?? 0) === 0}><PointPieChart data={data?.studentStatus ?? []} /></ChartPanel>
      <ChartPanel title="Admin status" empty={(data?.adminStatus.length ?? 0) === 0}><PointPieChart data={data?.adminStatus ?? []} /></ChartPanel>
      <ChartPanel title="Email delivery status" empty={(data?.emailStatus.length ?? 0) === 0}><PointPieChart data={data?.emailStatus ?? []} /></ChartPanel>
    </div>
    <div className="mt-6"><TopResearchList items={data?.topResearch ?? []} /></div>
  </>;
}
