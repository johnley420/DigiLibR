import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowDownToLine, BarChart3, BookOpen, FileText, LineChart as LineChartIcon } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { Button } from '../../components/ui/Button';
import { studentService } from '../../services/studentService';
import type { StudentDashboardData } from '../../types/student';

function StatCard({ title, value, icon: Icon }: { title: string; value: number; icon: typeof BookOpen }) {
  return <Panel className="p-5"><div className="flex items-center justify-between"><span className="grid size-11 place-items-center rounded-xl bg-sage text-green"><Icon size={21} /></span><span className="font-display text-3xl text-green">{value}</span></div><p className="mt-5 text-sm font-semibold">{title}</p></Panel>;
}

function ChartPanel({ title, children, empty }: { title: string; children: ReactNode; empty: boolean }) {
  return <Panel className="min-h-80"><div className="flex items-center justify-between border-b border-line px-5 py-4 md:px-6 md:py-5"><h2 className="text-sm font-semibold">{title}</h2><LineChartIcon size={18} className="shrink-0 text-muted" aria-hidden="true" /></div>{empty ? <EmptyState icon={BarChart3} title="No activity yet" description="Your chart will update once research activity is recorded." /> : <div className="overflow-x-auto p-3 md:p-4"><div className="h-72 min-w-[520px]" role="img" aria-label={title}>{children}</div></div>}</Panel>;
}

export default function StudentDashboardPage() {
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    studentService.dashboard(controller.signal).then(setData).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);
  if (loading) return <div className="space-y-6" role="status" aria-label="Loading Student dashboard"><LoadingSkeleton className="h-28" /><div className="grid gap-4 sm:grid-cols-4"><LoadingSkeleton className="h-28" /><LoadingSkeleton className="h-28" /><LoadingSkeleton className="h-28" /><LoadingSkeleton className="h-28" /></div><LoadingSkeleton className="h-80" /><span className="sr-only">Loading Student dashboard analytics.</span></div>;
  const summary = data?.summary ?? { totalResearchViewed: 0, qualitativeResearchViewed: 0, quantitativeResearchViewed: 0, researchDownloads: 0 };
  return <>
    <PageHeader eyebrow="Student Dashboard" title="Your research activity" description="Your dashboard is calculated from the actual research you view and download in the repository." action={<Link to="/student/research"><Button>Browse research</Button></Link>} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard title="Total Research Viewed" value={summary.totalResearchViewed} icon={BookOpen} />
      <StatCard title="Qualitative Research Viewed" value={summary.qualitativeResearchViewed} icon={FileText} />
      <StatCard title="Quantitative Research Viewed" value={summary.quantitativeResearchViewed} icon={BarChart3} />
      <StatCard title="Research Downloads" value={summary.researchDownloads} icon={ArrowDownToLine} />
    </div>
    <div className="mt-6 grid gap-6 xl:grid-cols-2">
      <ChartPanel title="Research Type Views" empty={!summary.totalResearchViewed}>
        <><ResponsiveContainer width="100%" height="100%"><BarChart data={data?.typeViews}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="views" fill="#455D33" radius={[8, 8, 0, 0]} isAnimationActive={false} /></BarChart></ResponsiveContainer><ul className="sr-only">{data?.typeViews.map((item) => <li key={item.name}>{item.name}: {item.views} views</li>)}</ul></>
      </ChartPanel>
      <ChartPanel title="Qualitative Research Activity" empty={(data?.qualitativeActivity.length ?? 0) === 0}>
        <><ResponsiveContainer width="100%" height="100%"><LineChart data={data?.qualitativeActivity}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" /><YAxis allowDecimals={false} /><Tooltip /><Line type="monotone" dataKey="count" stroke="#455D33" strokeWidth={3} dot isAnimationActive={false} /></LineChart></ResponsiveContainer><ul className="sr-only">{data?.qualitativeActivity.map((item) => <li key={item.date}>{item.date}: {item.count} qualitative views</li>)}</ul></>
      </ChartPanel>
      <ChartPanel title="Quantitative Research Activity" empty={(data?.quantitativeActivity.length ?? 0) === 0}>
        <><ResponsiveContainer width="100%" height="100%"><LineChart data={data?.quantitativeActivity}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" /><YAxis allowDecimals={false} /><Tooltip /><Line type="monotone" dataKey="count" stroke="#9a7a35" strokeWidth={3} dot isAnimationActive={false} /></LineChart></ResponsiveContainer><ul className="sr-only">{data?.quantitativeActivity.map((item) => <li key={item.date}>{item.date}: {item.count} quantitative views</li>)}</ul></>
      </ChartPanel>
    </div>
  </>;
}
