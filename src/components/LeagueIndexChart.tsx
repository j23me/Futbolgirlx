import { useMemo, useState, type PointerEvent } from 'react';
import type { PricePoint } from '../types';

export function LeagueIndexChart({ points, change }: { points: PricePoint[]; change: number | null }) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const width = 320;
  const height = 132;
  const padding = 8;
  const color = change === null || change >= 0 ? '#16a34a' : '#dc2626';

  const { line, coords } = useMemo(() => {
    if (points.length < 2) return { line: '', coords: [] as number[][] };
    const values = points.map((point) => point.p);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const timeSpan = points[points.length - 1].t - points[0].t || 1;
    const coords = values.map((value, index) => [
      padding + ((points[index].t - points[0].t) / timeSpan) * (width - padding * 2),
      height - padding - ((value - min) / span) * (height - padding * 2),
    ]);
    const line = coords.map(([x, y], index) =>
      `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`,
    ).join(' ');
    return { line, coords };
  }, [points]);

  if (points.length < 2) {
    return <p className="py-6 text-center text-sm text-ink-400">Not enough history for this timeframe.</p>;
  }

  function onPointerMove(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * width;
    let nearest = 0;
    let distance = Infinity;
    coords.forEach(([pointX], index) => {
      const currentDistance = Math.abs(pointX - x);
      if (currentDistance < distance) {
        nearest = index;
        distance = currentDistance;
      }
    });
    setHoverIndex(nearest);
  }

  const activeIndex = hoverIndex ?? points.length - 1;
  const activePoint = points[activeIndex];
  const activeCoord = coords[activeIndex];
  const date = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(activePoint.t);

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height={height}
        role="img"
        aria-label="Interactive league index history chart"
        onPointerMove={onPointerMove}
        onPointerLeave={() => setHoverIndex(null)}
        className="touch-pan-y"
      >
        {[0.25, 0.5, 0.75].map((position) => (
          <line
            key={position}
            x1={padding}
            x2={width - padding}
            y1={position * height}
            y2={position * height}
            stroke="currentColor"
            className="text-ink-200 dark:text-ink-800"
            strokeDasharray="3 4"
          />
        ))}
        <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <line
          x1={activeCoord[0]}
          x2={activeCoord[0]}
          y1={padding}
          y2={height - padding}
          stroke={color}
          strokeDasharray="3 3"
          opacity="0.55"
        />
        <circle cx={activeCoord[0]} cy={activeCoord[1]} r="4" fill={color} stroke="white" strokeWidth="2" />
      </svg>
      <div className="flex items-center justify-between px-1 text-[11px] text-ink-400 tabular">
        <span>{new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(points[0].t)}</span>
        <span aria-live="polite" className="font-semibold text-ink-700 dark:text-ink-200">
          {date} · {activePoint.p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
        <span>{new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(points[points.length - 1].t)}</span>
      </div>
    </div>
  );
}
