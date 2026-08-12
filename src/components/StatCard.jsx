export default function StatCard({ label, value, icon, accent = 'brand' }) {
  const accents = {
    brand: 'text-brand-600 dark:text-brand-300',
    amber: 'text-amber-600 dark:text-amber-300',
    emerald: 'text-emerald-600 dark:text-emerald-300',
    rose: 'text-rose-600 dark:text-rose-300',
  }
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-800">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</span>
        {icon && <span className="text-lg">{icon}</span>}
      </div>
      <div className={`mt-2 text-3xl font-bold ${accents[accent]}`}>{value}</div>
    </div>
  )
}
