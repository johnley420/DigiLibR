import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../ui/Button';

export function Pagination({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (page: number) => void }) {
  const pages = Array.from({ length: Math.min(totalPages, 5) }, (_, index) => Math.max(1, Math.min(totalPages - 4, page - 2)) + index)
    .filter((value, index, array) => value >= 1 && value <= totalPages && array.indexOf(value) === index);
  return (
    <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
      <Button variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={15} />Previous</Button>
      {pages.map((item) => <button key={item} type="button" onClick={() => onPage(item)} aria-current={item === page ? 'page' : undefined}
        className={`grid size-10 place-items-center rounded-lg border text-xs font-semibold ${item === page ? 'border-green bg-green text-white' : 'border-line bg-white text-muted hover:bg-sage hover:text-green'}`}>{item}</button>)}
      <Button variant="secondary" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Next<ChevronRight size={15} /></Button>
    </nav>
  );
}
