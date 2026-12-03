import React from 'react';

/**
 * Compact labelled figure for the results grid. Renders as a label-left /
 * value-right row on mobile (full width, so large local-currency totals fit on
 * one line) and as a stacked card from sm up.
 */
const StatTile: React.FC<{ label: string; value: string; accent?: string }> = ({ label, value, accent }) => {
    // Scale the figure down as it grows so big euro totals stay on one line
    // instead of breaking mid-number.
    const len = value.length;
    const valueClass = len > 14 ? 'text-[10px]' : len > 11 ? 'text-[11px]' : len > 8 ? 'text-xs' : 'text-sm';
    return (
        <div className="rounded-xl bg-neutral-50 border border-neutral-100 p-2.5 sm:p-3 min-w-0 flex items-center justify-between gap-3 sm:block">
            <div className="flex items-center gap-1.5 min-w-0">
                {accent && <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: accent }} />}
                <span className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500 leading-tight">{label}</span>
            </div>
            <p className={`${valueClass} font-bold text-neutral-800 tabular-nums whitespace-nowrap leading-tight min-w-0 text-right sm:text-left sm:mt-1`} title={value}>{value}</p>
        </div>
    );
};

export default StatTile;
