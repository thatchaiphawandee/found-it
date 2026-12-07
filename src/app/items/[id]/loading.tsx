import { PageSkeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <PageSkeleton>
      <div className="grid gap-6 lg:grid-cols-2" aria-hidden>
        <div className="aspect-[4/3] animate-pulse rounded-2xl bg-slate-100 motion-reduce:animate-none" />
        <div className="space-y-3">
          <div className="h-5 w-20 rounded-full bg-slate-100" />
          <div className="h-8 w-2/3 rounded bg-slate-100" />
          <div className="h-4 w-1/2 rounded bg-slate-100" />
          <div className="h-24 rounded-xl bg-slate-100" />
        </div>
      </div>
    </PageSkeleton>
  );
}
