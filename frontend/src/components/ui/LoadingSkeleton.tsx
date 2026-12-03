import { cn } from '../../utils/cn';

export function LoadingSkeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded-xl bg-line/70', className)} />;
}

export function PageLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-6 md:p-10" role="status" aria-label="Loading page">
      <LoadingSkeleton className="h-5 w-28" />
      <LoadingSkeleton className="h-10 w-2/3 max-w-sm" />
      <div className="grid gap-5 sm:grid-cols-3">
        {[0, 1, 2].map((value) => <LoadingSkeleton key={value} className="h-32" />)}
      </div>
      <LoadingSkeleton className="h-72 w-full" />
      <span className="sr-only">Loading your workspace…</span>
    </div>
  );
}
