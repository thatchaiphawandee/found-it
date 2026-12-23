// Grey shapes the size of the real content, shown while a page loads.
export function CardGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="space-y-2">
          <div className="aspect-square animate-pulse rounded-lg bg-slate-100 motion-reduce:animate-none" />
          <div className="h-4 w-3/4 rounded bg-slate-100" />
          <div className="h-3 w-1/2 rounded bg-slate-100" />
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
