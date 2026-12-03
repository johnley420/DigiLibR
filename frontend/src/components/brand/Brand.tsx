import { cn } from '../../utils/cn';

export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className={cn('grid shrink-0 place-items-center overflow-hidden', className)}>
      <img src="/school-logo.png" alt="" className="size-full object-contain" />
    </span>
  );
}

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <BrandLogo className="size-11" />
      <div className="leading-tight">
        <span className={cn('block text-xl font-semibold leading-none tracking-[-0.04em]', light ? 'text-white' : 'text-green')}>
          DigiLib<span className={light ? 'text-cream' : 'text-green/60'}>R</span>
        </span>
        <span className={cn('mt-1.5 block text-[9px] font-semibold uppercase leading-tight tracking-[0.13em]', light ? 'text-cream/90' : 'text-green/80')}>
          Digital Library for Research
        </span>
        <span className={cn('mt-1 block text-[8px] font-medium uppercase leading-tight tracking-[0.16em]', light ? 'text-white/60' : 'text-muted')}>
          Calinan National Highschool
        </span>
      </div>
    </div>
  );
}

export function AcademicSeal({ className }: { className?: string }) {
  return (
    <div className={cn('academic-seal', className)} role="img" aria-label="DigiLibR — Digital Library for Research, Calinan National Highschool">
      <div className="academic-seal-inner">
        <img src="/school-logo.png" alt="" className="size-full scale-[1.06] object-contain" />
      </div>
    </div>
  );
}