interface Segment {
  label: string;
  value: number;
  color: string;
}

export function DonutChart({ segments, centerLabel = "Total" }: { segments: Segment[]; centerLabel?: string }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-center lg:flex-col xl:flex-row">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90" role="img" aria-label="Status breakdown">
          <circle cx="80" cy="80" r={radius} fill="none" stroke="#F1F5F9" strokeWidth="16" />
          {total > 0 &&
            segments
              .filter((s) => s.value > 0)
              .map((s) => {
                const length = (s.value / total) * circumference;
                const circle = (
                  <circle
                    key={s.label}
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke={s.color}
                    strokeWidth="16"
                    strokeDasharray={`${length} ${circumference - length}`}
                    strokeDashoffset={-offset}
                  />
                );
                offset += length;
                return circle;
              })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold text-slate-900">{total}</span>
          <span className="text-xs text-slate-500">{centerLabel}</span>
        </div>
      </div>

      <ul className="w-full max-w-[200px] space-y-2.5">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-slate-600">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
            <span className="font-medium text-slate-900">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const STATUS_COLORS = {
  Pending: "#F59E0B",
  Confirmed: "#2563EB",
  Completed: "#10B981",
  Rejected: "#EF4444",
  Cancelled: "#CBD5E1",
};
