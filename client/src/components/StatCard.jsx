export default function StatCard({ label, value, hint, icon: Icon }) {
  return (
    <div className="rounded-xl border border-borderline bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            {label}
          </p>
          <p className="mt-2 text-2xl font-semibold text-ink">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
        </div>
        {Icon && (
          <div className="rounded-lg bg-canvas p-2.5 text-accent">
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
