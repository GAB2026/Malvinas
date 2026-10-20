export function Skeleton({ label }: { label: string }) {
  return (
    <div className="max-w-md mx-auto p-6 space-y-3" role="status" aria-live="polite" data-testid="status-loading">
      <p className="text-sm text-muted-foreground mb-4">{label}</p>
      {[90, 100, 75, 95, 60, 85].map((w, i) => (
        <div key={i} className="h-3 rounded bg-muted shimmer" style={{ width: `${w}%`, animationDelay: `${i * 120}ms` }} />
      ))}
    </div>
  );
}
