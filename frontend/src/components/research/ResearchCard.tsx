import { ArrowDownToLine, BookOpen, CalendarDays, Eye, FileText, GraduationCap, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { studentService } from '../../services/studentService';
import { StatusBadge } from '../ui/StatusBadge';
import type { ResearchCardData } from '../../types/student';

export function ResearchCard({ item }: { item: ResearchCardData }) {
  return (
    <article className="group rounded-2xl border border-line bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-green/20 hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-sage text-green"><FileText size={23} strokeWidth={1.4} /></span>
        <StatusBadge tone={item.researchType === 'QUALITATIVE' ? 'success' : 'warning'}>{item.researchType === 'QUALITATIVE' ? 'Qualitative' : 'Quantitative'}</StatusBadge>
      </div>
      <h2 className="mt-5 line-clamp-2 text-base font-semibold leading-6 text-ink">{item.title}</h2>
      <dl className="mt-5 grid grid-cols-2 gap-3 text-xs text-muted">
        <div className="flex items-center gap-2"><CalendarDays size={15} className="text-green" />{new Date(item.datePublished).toLocaleDateString()}</div>
        <div className="flex items-center gap-2"><GraduationCap size={15} className="text-green" />Grade {item.gradeLevel}</div>
        <div className="flex items-center gap-2"><Eye size={15} className="text-green" />{item.viewCount} views</div>
        <div className="flex items-center gap-2"><ArrowDownToLine size={15} className="text-green" />{item.downloadCount} downloads</div>
      </dl>
      <div className="mt-5 flex items-start gap-2 text-xs leading-5 text-muted"><UsersRound size={15} className="mt-0.5 shrink-0 text-green" /><span className="line-clamp-2">{item.members.length ? item.members.join(', ') : 'Members not listed'}</span></div>
      <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-5">
        <Link to={`/student/research/document/${item.id}`} className="button button-primary flex-1"><BookOpen size={15} />View PDF</Link>
        <a href={studentService.researchDownloadUrl(item.id)} className="button button-secondary flex-1"><ArrowDownToLine size={15} />Download</a>
      </div>
    </article>
  );
}
