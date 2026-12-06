import React, { useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PriceHistoryEntry } from '@/src/shared/types';
import { toIntlLocale } from '@/src/shared/utils/intlLocale';
import { fmtDate, fmtDateShort, fmtEur, pct } from '../../../domain/priceFormat';
import { H, PAD, PH, W, priceTrendGeometry } from '../../../domain/priceTrendGeometry';

/** The price trend as an area chart (plain SVG), with a hover tooltip per change. */
interface PriceTrendChartProps {
  entries: PriceHistoryEntry[];
}

const PriceTrendChart: React.FC<PriceTrendChartProps> = ({ entries }) => {
  const { i18n } = useTranslation();
  const locale = toIntlLocale(i18n.language);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const uid = useId();

  const { points, yTicks, xTicks, linePath, areaPath, isOverall } = useMemo(() => priceTrendGeometry(entries, locale), [entries, locale]);

  const hovered = hoverIdx != null ? points[hoverIdx] : null;
  const lineColor = isOverall ? '#22c55e' : '#ef4444';
  const gradId = `${uid}-grad`;
  const gradStart = isOverall ? '#22c55e' : '#ef4444';

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto"
        onMouseLeave={() => setHoverIdx(null)}
        onMouseMove={(e) => {
          const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const mx = ((e.clientX - rect.left) / rect.width) * W;
          let ci = 0;
          let cd = Infinity;
          points.forEach((p, i) => {
            const d = Math.abs(p.x - mx);
            if (d < cd) { cd = d; ci = i; }
          });
          setHoverIdx(ci);
        }}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={gradStart} stopOpacity="0.28" />
            <stop offset="100%" stopColor={gradStart} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Y grid + labels */}
        {yTicks.map((t, i) => (
          <g key={i}>
            <line x1={PAD.left} x2={W - PAD.right} y1={t.y} y2={t.y} stroke="#f1f5f9" strokeWidth="1" />
            <text x={PAD.left - 8} y={t.y + 4} fontSize="10" fill="#94a3b8" textAnchor="end">{t.label}</text>
          </g>
        ))}

        {/* X labels */}
        {xTicks.map((p, i) => (
          <text key={i} x={p.x} y={H - PAD.bottom + 16} fontSize="10" fill="#94a3b8" textAnchor="middle">
            {fmtDateShort(p.entry.changedAt, locale)}
          </text>
        ))}

        {/* Area fill */}
        {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}

        {/* Line */}
        <path d={linePath} stroke={lineColor} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />

        {/* Change-type event dots */}
        {points.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={hoverIdx === i ? 6 : 4}
            fill={p.entry.changeType === 'increase' ? '#22c55e' : p.entry.changeType === 'decrease' ? '#ef4444' : '#6366f1'}
            stroke="white"
            strokeWidth="2"
          />
        ))}

        {/* Hover guide */}
        {hovered && (
          <line
            x1={hovered.x} x2={hovered.x}
            y1={PAD.top} y2={PAD.top + PH}
            stroke="#64748b"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
        )}
      </svg>

      {/* Hover tooltip */}
      {hovered && (
        <div
          className="absolute pointer-events-none bg-neutral-900 text-white text-xs rounded-xl shadow-xl px-3 py-2 z-10 whitespace-nowrap"
          style={{ left: `${(hovered.x / W) * 100}%`, top: 8, transform: 'translateX(-50%)' }}
        >
          <p className="font-bold">{fmtDate(hovered.entry.changedAt, locale)}</p>
          <p className="text-base font-black mt-0.5">{fmtEur(hovered.entry.price, locale)}</p>
          {hovered.entry.previousPrice != null && (
            <p className={`text-[11px] mt-0.5 ${hovered.entry.changeType === 'increase' ? 'text-green-400' : hovered.entry.changeType === 'decrease' ? 'text-red-400' : 'text-neutral-400'}`}>
              {hovered.entry.changeType === 'increase' ? '▲' : hovered.entry.changeType === 'decrease' ? '▼' : '●'}{' '}
              {fmtEur(Math.abs(hovered.entry.price - hovered.entry.previousPrice), locale)}
              {hovered.entry.percentageChange != null && ` (${pct(hovered.entry.percentageChange)})`}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

// ── Per-Change Bar Chart ───────────────────────────────────────────────────────

export default PriceTrendChart;
