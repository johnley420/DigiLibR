import { ArrowRight, BookOpen, Microscope, Sigma } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { studentService } from '../../services/studentService';
import type { ResearchOptionsData } from '../../types/student';

export default function SelectResearchPage() {
  const [data, setData] = useState<ResearchOptionsData | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    studentService.researchOptions(controller.signal).then(setData).catch(() => setData({ counts: { qualitative: 0, quantitative: 0 }, gradeLevels: [] }));
    return () => controller.abort();
  }, []);
  const cards = [
    { type: 'qualitative' as const, title: 'Qualitative Research', icon: Microscope, count: data?.counts.qualitative, description: 'Explore interviews, observations, case studies, experiences, and meaning-making research.' },
    { type: 'quantitative' as const, title: 'Quantitative Research', icon: Sigma, count: data?.counts.quantitative, description: 'Browse measurable studies, surveys, statistical analysis, numerical trends, and experiments.' },
  ];
  return <>
    <PageHeader eyebrow="Select Research" title="Choose a research approach" description="Start with the type of student research you want to explore. Your selection is recorded for repository activity monitoring." />
    <div className="grid gap-6 lg:grid-cols-2">
      {cards.map(({ type, title, icon: Icon, count, description }) => <Link key={type} to={`/student/research/${type}`} onClick={() => { void studentService.selectResearchType(type); }}>
        <Panel className="group relative overflow-hidden p-7 transition hover:-translate-y-1 hover:border-green/25 hover:shadow-md">
          <BookOpen className="absolute -right-8 -top-8 text-sage" size={170} strokeWidth={0.6} />
          <div className="relative"><span className="grid size-14 place-items-center rounded-2xl bg-green text-cream"><Icon size={29} strokeWidth={1.5} /></span>
            <h2 className="mt-7 font-display text-3xl text-green">{title}</h2><p className="mt-3 max-w-md text-sm leading-7 text-muted">{description}</p>
            <div className="mt-8 flex items-center justify-between gap-4"><span className="text-sm font-semibold text-ink">{count === undefined ? <LoadingSkeleton className="h-5 w-24" /> : `${count} active documents`}</span><span className="inline-flex items-center gap-2 text-xs font-semibold text-green group-hover:gap-3">Browse now<ArrowRight size={15} /></span></div>
          </div>
        </Panel>
      </Link>)}
    </div>
  </>;
}
