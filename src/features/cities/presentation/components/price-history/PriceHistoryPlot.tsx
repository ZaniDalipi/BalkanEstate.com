import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CHART_HEIGHT,
  CHART_PADDING,
  CHART_WIDTH,
  PLOT_BOTTOM,
  ChartGeometry,
  closestPointIndex,
} from '../../../domain/priceHistoryChart';
import PriceHistoryTooltip from './PriceHistoryTooltip';

export interface PriceHistoryPlotProps {
  geometry: ChartGeometry;
  city: string;
}

const LINE = '#3b82f6';
const MUTED = '#94a3b8';

/** The SVG area chart: grid, line, recorded-quarter dots and the hover card. */
const PriceHistoryPlot: React.FC<PriceHistoryPlotProps> = ({ geometry, city }) => {
  const { t } = useTranslation();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const { points, linePath, areaPath, yTicks, xTicks } = geometry;
  const hovered = hoverIdx != null ? points[hoverIdx] : null;

  const onMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    setHoverIdx(closestPointIndex(points, ((e.clientX - rect.left) / rect.width) * CHART_WIDTH));
  };

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        className="w-full h-auto"
        role="img"
        aria-label={t('exploreCities:ui.priceHistoryChart.chartLabel', 'Quarterly price per m² for {{city}}', { city })}
        onMouseLeave={() => setHoverIdx(null)}
        onMouseMove={onMouseMove}
      >
        <defs>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={LINE} stopOpacity="0.35" />
            <stop offset="100%" stopColor={LINE} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => (
          <g key={tick.y}>
            <line x1={CHART_PADDING.left} x2={CHART_WIDTH - CHART_PADDING.right} y1={tick.y} y2={tick.y} stroke="#f1f5f9" strokeWidth="1" />
            <text x={CHART_PADDING.left - 8} y={tick.y + 3} fontSize="10" fill={MUTED} textAnchor="end">
              €{tick.value.toLocaleString()}
            </text>
          </g>
        ))}

        {xTicks.map((p) => (
          <text key={p.point.period} x={p.x} y={CHART_HEIGHT - CHART_PADDING.bottom + 16} fontSize="10" fill={MUTED} textAnchor="middle">
            {p.point.period}
          </text>
        ))}

        <path d={areaPath} fill="url(#areaGrad)" />
        <path d={linePath} stroke={LINE} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />

        {/* Recorded quarters: solid dots; the running quarter is hollow */}
        {points.filter((p) => p.point.recorded).map((p) => (
          <circle
            key={p.point.period}
            data-testid="recorded-quarter"
            cx={p.x}
            cy={p.y}
            r="3.5"
            fill={p.point.complete === false ? 'white' : LINE}
            stroke={LINE}
            strokeWidth="1.5"
          />
        ))}

        {hovered && (
          <>
            <line x1={hovered.x} x2={hovered.x} y1={CHART_PADDING.top} y2={PLOT_BOTTOM} stroke={LINE} strokeDasharray="3 3" strokeWidth="1" />
            <circle cx={hovered.x} cy={hovered.y} r="5" fill="white" stroke={LINE} strokeWidth="2.5" />
          </>
        )}
      </svg>

      {hovered && <PriceHistoryTooltip point={hovered.point} leftPercent={(hovered.x / CHART_WIDTH) * 100} />}
    </div>
  );
};

export default PriceHistoryPlot;
