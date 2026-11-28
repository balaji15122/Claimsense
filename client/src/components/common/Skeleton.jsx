// [ClaimSense] Deps: tailwindcss | Purpose: Animated placeholder card shown while case or dashboard data is loading.
export function SkeletonCard() {
  return (
    <div
      className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      aria-hidden="true"
    >
      <div className="h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="mt-4 h-7 w-1/2 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="mt-4 h-3 w-2/3 rounded bg-slate-100 dark:bg-slate-800" />
    </div>
  );
}
