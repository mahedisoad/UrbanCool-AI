export function Skeleton() {
  return (
    <div className="space-y-4 animate-pulse" aria-label="Loading environmental data">
      <div className="h-36 rounded-xl bg-slate-200 dark:bg-slate-800" />
      <div className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="h-44 rounded-xl bg-slate-200 dark:bg-slate-800" />
    </div>
  )
}
