import type { ChartPoint } from "@/shared/types";

export function LineChart({ data, color = "#2563EB" }: { data: ChartPoint[]; color?: string }) {
  if (data.length === 0) return null;

  const W = 640;
  const H = 240;
  const pad = { top: 16, right: 12, bottom: 30, left: 30 };
  const peak = Math.max(4, ...data.map((d) => d.value));
  const max = Math.ceil(peak / 4) * 4;
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;

  const x = (i: number) => pad.left + (i * innerW) / Math.max(1, data.length - 1);
  const y = (v: number) => pad.top + (1 - v / max) * innerH;

  const points = data.map((d, i) => ({ x: x(i), y: y(d.value) }));
  const line = points.reduce((path, point, i) => {
    if (i === 0) return `M${point.x},${point.y}`;
    const prev = points[i - 1];
    const mid = (prev.x + point.x) / 2;
    return `${path} C${mid},${prev.y} ${mid},${point.y} ${point.x},${point.y}`;
  }, "");
  const area = `${line} L${points[points.length - 1].x},${H - pad.bottom} L${points[0].x},${H - pad.bottom} Z`;
  const gradientId = `line-fill-${color.replace("#", "")}`;
  const ticks = [0, 1, 2, 3, 4].map((i) => (max * i) / 4);
  const labelEvery = Math.ceil(data.length / 7);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Appointments trend">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.18" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>

      {ticks.map((tick) => (
        <g key={tick}>
          <line
            x1={pad.left}
            x2={W - pad.right}
            y1={y(tick)}
            y2={y(tick)}
            stroke="#E2E8F0"
            strokeDasharray={tick === 0 ? undefined : "3 4"}
          />
          <text x={pad.left - 8} y={y(tick) + 4} textAnchor="end" fontSize="11" fill="#94A3B8">
            {tick}
          </text>
        </g>
      ))}

      <path d={area} fill={`url(#${gradientId})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" />

      {points.map((point, i) => (
        <g key={i}>
          <circle cx={point.x} cy={point.y} r="3.5" fill="white" stroke={color} strokeWidth="2" />
          <title>{`${data[i].label}: ${data[i].value}`}</title>
          {i % labelEvery === 0 && (
            <text x={point.x} y={H - 8} textAnchor="middle" fontSize="11" fill="#94A3B8">
              {data[i].label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
