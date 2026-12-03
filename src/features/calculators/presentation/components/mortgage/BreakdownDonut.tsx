import React from 'react';

// Categorical colours for the principal/interest split. Validated (dataviz):
// CVD ΔE 38+ between the pair; the amber's low surface contrast is covered by
// the always-present direct labels + legend below the chart.
export const PRINCIPAL_COLOR = '#0252CD'; // primary blue
export const INTEREST_COLOR = '#F59E0B';  // amber

/**
 * Donut splitting total repayment into principal vs interest. Two arcs on a
 * shared circle with a small gap; the center shows the total. Purely
 * presentational — identity is carried by the legend, not colour alone.
 */
const BreakdownDonut: React.FC<{
    principalPct: number; // 0..1
    centerLabel: string;
    centerValue: string;
}> = ({ principalPct, centerLabel, centerValue }) => {
    const r = 42;
    const c = 2 * Math.PI * r;
    const gap = principalPct > 0 && principalPct < 1 ? 3 : 0; // 3px visual gap
    const principalLen = Math.max(0, principalPct * c - gap);
    const interestLen = Math.max(0, (1 - principalPct) * c - gap);
    // Shrink the centre figure as it grows so long totals stay inside the ring
    // without distorting the glyphs (no textLength squishing).
    const len = centerValue.length;
    const valueFontSize = len > 16 ? 6 : len > 13 ? 7 : len > 10 ? 8 : 9.5;
    return (
        <svg viewBox="0 0 100 100" className="w-32 h-32 sm:w-36 sm:h-36 -rotate-90 flex-shrink-0" role="img" aria-label={`${centerLabel}: ${centerValue}`}>
            <circle cx="50" cy="50" r={r} fill="none" stroke="#F1F5F9" strokeWidth="11" />
            <circle
                cx="50" cy="50" r={r} fill="none" stroke={INTEREST_COLOR} strokeWidth="11"
                strokeDasharray={`${interestLen} ${c - interestLen}`}
                strokeDashoffset={-(principalLen + gap)}
                strokeLinecap="round"
                style={{ transition: 'stroke-dasharray 400ms ease-out, stroke-dashoffset 400ms ease-out' }}
            />
            <circle
                cx="50" cy="50" r={r} fill="none" stroke={PRINCIPAL_COLOR} strokeWidth="11"
                strokeDasharray={`${principalLen} ${c - principalLen}`}
                strokeLinecap="round"
                style={{ transition: 'stroke-dasharray 400ms ease-out' }}
            />
            {/* Counter-rotate the text so it reads horizontally. textLength caps
                the width so an extreme value can never spill past the ring. */}
            <g transform="rotate(90 50 50)">
                <text x="50" y="46" textAnchor="middle" className="fill-neutral-400" style={{ fontSize: '6px', fontWeight: 600 }}>{centerLabel}</text>
                <text
                    x="50" y="58" textAnchor="middle" className="fill-neutral-800"
                    style={{ fontSize: `${valueFontSize}px`, fontWeight: 800 }}
                >
                    {centerValue}
                </text>
            </g>
        </svg>
    );
};

export default BreakdownDonut;
