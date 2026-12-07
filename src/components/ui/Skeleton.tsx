// Grey shapes the size of the real content, shown while a page loads.
export function CardGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card flex overflow-hidden sm:flex-col">
          <div className="w-24 shrink-0 animate-pulse bg-slate-100 sm:aspect-[4/3] sm:w-full motion-reduce:animate-none" />
          <div className="flex-1 space-y-2 p-3 sm:p-4">
            <div className="h-4 w-14 rounded-full bg-slate-100" />
            <div className="h-4 w-3/4 rounded bg-slate-100" />
            <div className="h-3 w-1/2 rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">กำลังโหลด</span>
      <div className="h-8 w-48 rounded bg-slate-100" aria-hidden />
      {children}
    </div>
  );
}
