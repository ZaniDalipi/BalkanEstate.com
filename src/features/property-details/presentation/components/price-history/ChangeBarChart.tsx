import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PriceHistoryEntry } from '@/src/shared/types';
import { toIntlLocale } from '@/src/shared/utils/intlLocale';
import { fmtDateShort, fmtEur } from '../../../domain/priceFormat';

/** Each change as a bar, up (green) or down (red), scaled to the largest change. */
interface ChangeBarChartProps {
  entries: PriceHistoryEntry[];
}

const ChangeBarChart: React.FC<ChangeBarChartProps> = ({ entries }) => {
  const { i18n } = useTranslation();
  const locale = toIntlLocale(i18n.language);
  const changes = entries.filter((e) => e.changeType !== 'initial' && e.previousPrice != null);
  if (changes.length === 0) return null;

  const amounts = changes.map((e) => e.price - (e.previousPrice ?? e.price));
  const maxAbs = Math.max(...amounts.map(Math.abs), 1);

  const BAR_H = 28;
  const BAR_GAP = 8;
  const LABEL_W = 72;
  const BAR_AREA = 280;
  const svgH = changes.length * (BAR_H + BAR_GAP) + 8;

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${LABEL_W + BAR_AREA + 80} ${svgH}`} className="w-full h-auto min-w-[320px]">
        {/* Center axis */}
        <line
          x1={LABEL_W + BAR_AREA / 2} x2={LABEL_W + BAR_AREA / 2}
          y1={0} y2={svgH}
          stroke="#e2e8f0" strokeWidth="1"
        />

        {changes.map((e, i) => {
          const delta = e.price - (e.previousPrice ?? e.price);
          const isPos = delta > 0;
          const barW = (Math.abs(delta) / maxAbs) * (BAR_AREA / 2 - 4);
          const cx = LABEL_W + BAR_AREA / 2;
          const y = i * (BAR_H + BAR_GAP) + 4;
          const barX = isPos ? cx : cx - barW;
          const color = isPos ? '#22c55e' : '#ef4444';

          return (
            <g key={e.id ?? i}>
              {/* Date label */}
              <text x={LABEL_W - 6} y={y + BAR_H / 2 + 4} fontSize="10" fill="#94a3b8" textAnchor="end">
                {fmtDateShort(e.changedAt, locale)}
              </text>

              {/* Bar */}
              <rect x={barX} y={y} width={Math.max(barW, 2)} height={BAR_H} rx="4" fill={color} fillOpacity="0.85" />

              {/* Amount label — always on the open side of the chart */}
              <text
                x={isPos ? barX + barW + 6 : cx + 6}
                y={y + BAR_H / 2 + 4}
                fontSize="10"
                fill={color}
                fontWeight="700"
                textAnchor="start"
              >
                {isPos ? '+' : ''}{fmtEur(delta, locale)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// ── Price Intervals Schedule (rentals) ─────────────────────────────────────────

export default ChangeBarChart;
