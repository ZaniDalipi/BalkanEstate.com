import React from 'react';
import type { Property } from '@/src/shared/types/models';
import { isBestValue } from '../../../domain/comparison';
import type { ComparisonRow } from '../../hooks/useComparisonRows';
import BestBadge from './BestBadge';
import CompareModalImage from './CompareModalImage';
import CompareActions from './CompareActions';

interface CompareCardsProps {
    properties: Property[];
    rows: ComparisonRow[];
    actions: { onClose: () => void; onRemove?: (id: string) => void; onViewProperty?: (property: Property) => void };
}

/** Phones and tablets: one card per home, its rows listed under the photo. */
const CompareCards: React.FC<CompareCardsProps> = ({ properties, rows, actions }) => (
    <div className="block md:hidden p-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {properties.map(p => (
                <div key={p.id} className="bg-white rounded-2xl border border-neutral-200 overflow-hidden shadow-sm">
                    <div className="p-3">
                        <CompareModalImage property={p} />
                        <CompareActions property={p} {...actions} />
                    </div>
                    <div className="border-t border-neutral-100">
                        {rows.map(row => {
                            const value = p[row.key];
                            const displayValue = row.format(p);
                            const isBest = isBestValue(value, row.bestValue);
                            const isArray = Array.isArray(displayValue);

                            return (
                                <div
                                    key={row.label}
                                    className={`flex justify-between items-start px-3 py-2.5 border-b border-neutral-50 last:border-b-0 ${isBest ? 'bg-emerald-50' : ''}`}
                                >
                                    <span className="text-xs font-medium text-neutral-500 flex-shrink-0 mr-2">{row.label}</span>
                                    <span className={`text-xs text-right ${isBest ? 'text-emerald-700 font-bold' : 'text-neutral-900'}`}>
                                        {isArray
                                            ? ((displayValue as string[]).length > 0 ? (displayValue as string[]).join(', ') : '-')
                                            : (displayValue ?? '-')
                                        }
                                        {isBest && <BestBadge />}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ))}
        </div>
    </div>
);

export default CompareCards;
