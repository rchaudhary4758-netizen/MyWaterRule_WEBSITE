export function PlumberCardSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start gap-4">
        <div className="h-16 w-16 shrink-0 animate-pulse rounded-xl bg-slate-200" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200" />
          <div className="h-3.5 w-24 animate-pulse rounded bg-slate-200" />
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <div className="h-5 w-20 animate-pulse rounded-full bg-slate-200" />
        <div className="h-5 w-24 animate-pulse rounded-full bg-slate-200" />
      </div>
      <div className="mt-4 h-3.5 w-2/3 animate-pulse rounded bg-slate-200" />
      <div className="mt-5 h-9 w-full animate-pulse rounded-lg bg-slate-200" />
    </div>
  );
}
