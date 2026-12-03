import { useId } from 'react';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { BarChart3, LineChart as LineChartIcon } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { EmptyState } from '../ui/EmptyState';
import { Panel } from '../ui/Panel';
import type { DashboardPoint, EngagementPoint, TopResearchPoint } from '../../types/dashboard';

const colors = ['#455D33', '#9a7a35', '#8FA776', '#D6B66D', '#6B7F50'];

export function StatCard({ title, value, icon: Icon }: { title: string; value: number; icon: LucideIcon }) {
  return <Panel className="p-5"><div className="flex items-center justify-between"><span className="grid size-11 place-items-center rounded-xl bg-sage text-green"><Icon size={21} aria-hidden="true" /></span><span className="font-display text-3xl text-green" aria-label={`${value} ${title}`}>{value}</span></div><p className="mt-5 text-sm font-semibold">{title}</p></Panel>;
}

export function ChartPanel({ title, children, empty, description }: { title: string; children: ReactNode; empty: boolean; description?: string }) {
  const titleId = useId();
  return <Panel className="min-h-80"><div className="flex items-center justify-between border-b border-line px-5 py-4 md:px-6 md:py-5"><div><h2 id={titleId} className="text-sm font-semibold">{title}</h2>{description && <p className="mt-1 text-xs leading-5 text-muted">{description}</p>}</div><LineChartIcon size={18} className="shrink-0 text-muted" aria-hidden="true" /></div>{empty ? <EmptyState icon={BarChart3} title="No dashboard data yet" description="This chart will update automatically once repository activity is recorded." /> : <div className="overflow-x-auto p-3 md:p-4"><div className="h-72 min-w-[520px]" role="img" aria-labelledby={titleId}>{children}</div></div>}</Panel>;
}

export function EngagementChart({ data }: { data: EngagementPoint[] }) {
  return <><ResponsiveContainer width="100%" height="100%"><AreaChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" /><YAxis allowDecimals={false} /><Tooltip /><Area type="monotone" dataKey="views" stackId="1" stroke="#455D33" fill="#8FA776" isAnimationActive={false} /><Area type="monotone" dataKey="downloads" stackId="1" stroke="#9a7a35" fill="#D6B66D" isAnimationActive={false} /></AreaChart></ResponsiveContainer><ul className="sr-only">{data.map((item) => <li key={item.date}>{item.date}: {item.views} views, {item.downloads} downloads</li>)}</ul></>;
}

export function PointBarChart({ data }: { data: DashboardPoint[] }) {
  return <><ResponsiveContainer width="100%" height="100%"><BarChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" fill="#455D33" radius={[8, 8, 0, 0]} isAnimationActive={false} /></BarChart></ResponsiveContainer><ul className="sr-only">{data.map((item) => <li key={item.label}>{item.label}: {item.count}</li>)}</ul></>;
}

export function PointPieChart({ data }: { data: DashboardPoint[] }) {
  return <><ResponsiveContainer width="100%" height="100%"><PieChart><Tooltip /><Pie data={data} dataKey="count" nameKey="label" innerRadius={58} outerRadius={94} paddingAngle={4} isAnimationActive={false}>{data.map((item, index) => <Cell key={item.label} fill={colors[index % colors.length]} />)}</Pie></PieChart></ResponsiveContainer><ul className="sr-only">{data.map((item) => <li key={item.label}>{item.label}: {item.count}</li>)}</ul></>;
}

export function TopResearchList({ items }: { items: TopResearchPoint[] }) {
  return <Panel className="divide-y divide-line"><div className="px-5 py-4 md:px-6 md:py-5"><h2 className="text-sm font-semibold">Top research engagement</h2><p className="mt-1 text-xs text-muted">Ranked by real views and downloads.</p></div>{items.length ? items.map((item, index) => <article key={item.id} className="grid gap-3 p-5 sm:grid-cols-[auto_1fr_auto]"><span className="grid size-10 place-items-center rounded-xl bg-sage font-semibold text-green" aria-label={`Rank ${index + 1}`}>{index + 1}</span><div className="min-w-0"><h3 className="break-words font-semibold text-ink">{item.title}</h3><p className="mt-1 text-xs text-muted">{item.views} view(s) · {item.downloads} download(s)</p></div><span className="font-display text-2xl text-green" aria-label={`${item.views + item.downloads} total engagements`}>{item.views + item.downloads}</span></article>) : <EmptyState icon={BarChart3} title="No engagement yet" description="Viewed and downloaded research will appear here." />}</Panel>;
}
