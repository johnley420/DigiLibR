import { useEffect, useState } from 'react';
import { ArrowDownToLine, Archive, BookOpen, Eye, GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { PageHeader } from '../../components/ui/PageHeader';
import { ChartPanel, EngagementChart, PointBarChart, PointPieChart, StatCard, TopResearchList } from '../../components/dashboard/AnalyticsDashboard';
import { adminService } from '../../services/adminService';
import type { AdminDashboardData } from '../../types/dashboard';

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { const controller = new AbortController(); adminService.dashboard(controller.signal).then(setData).finally(() => { if (!controller.signal.aborted) setLoading(false); }); return () => controller.abort(); }, []);
  if (loading) return <div className="space-y-6" role="status" aria-label="Loading Admin dashboard"><LoadingSkeleton className="h-28" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"><LoadingSkeleton className="h-28" /><LoadingSkeleton className="h-28" /><LoadingSkeleton className="h-28" /><LoadingSkeleton className="h-28" /><LoadingSkeleton className="h-28" /></div><LoadingSkeleton className="h-96" /><span className="sr-only">Loading Admin dashboard analytics.</span></div>;
  const summary = data?.summary ?? { activeResearch: 0, archivedResearch: 0, totalViews: 0, totalDownloads: 0, managedStudents: 0 };
  return <>
    <PageHeader eyebrow="Admin Dashboard" title="Your repository impact" description="Live analytics from your uploaded research, managed students, and student engagement history." action={<Link to="/admin/research/upload"><Button>Upload research</Button></Link>} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <StatCard title="Active Research" value={summary.activeResearch} icon={BookOpen} />
      <StatCard title="Archived Research" value={summary.archivedResearch} icon={Archive} />
      <StatCard title="Research Views" value={summary.totalViews} icon={Eye} />
      <StatCard title="Downloads" value={summary.totalDownloads} icon={ArrowDownToLine} />
      <StatCard title="Managed Students" value={summary.managedStudents} icon={GraduationCap} />
    </div>
    <div className="mt-6 grid gap-6 xl:grid-cols-2">
      <ChartPanel title="30-day engagement" description="Views and downloads for your uploaded documents." empty={(data?.engagement.length ?? 0) === 0}><EngagementChart data={data?.engagement ?? []} /></ChartPanel>
      <ChartPanel title="Monthly uploads" description="Research records you uploaded over the last year." empty={(data?.uploadsByMonth.length ?? 0) === 0}><PointBarChart data={data?.uploadsByMonth ?? []} /></ChartPanel>
      <ChartPanel title="Research by type" empty={(data?.researchByType.length ?? 0) === 0}><PointPieChart data={data?.researchByType ?? []} /></ChartPanel>
      <ChartPanel title="Managed student status" empty={(data?.studentStatus.length ?? 0) === 0}><PointPieChart data={data?.studentStatus ?? []} /></ChartPanel>
    </div>
    <div className="mt-6"><TopResearchList items={data?.topResearch ?? []} /></div>
  </>;
}
