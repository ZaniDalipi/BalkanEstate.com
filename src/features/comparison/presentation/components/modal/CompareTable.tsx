import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { isBestValue } from '../../../domain/comparison';
import type { ComparisonRow } from '../../hooks/useComparisonRows';
import BestBadge from './BestBadge';
import CompareModalImage from './CompareModalImage';
import CompareActions from './CompareActions';

interface CompareTableProps {
    properties: Property[];
    rows: ComparisonRow[];
    actions: { onClose: () => void; onRemove?: (id: string) => void; onViewProperty?: (property: Property) => void };
}

/** Desktop: one column per home, one row per feature, the feature names kept in view. */
const CompareTable: React.FC<CompareTableProps> = ({ properties, rows, actions }) => {
    const { t } = useTranslation(['property']);
    return (
        <div className="hidden md:block overflow-x-auto">
            <table className="w-full border-collapse">
                <thead>
                    <tr className="border-b-2 border-neutral-200">
                        <th className="p-4 text-left font-bold text-neutral-700 min-w-[140px] sticky left-0 bg-white z-10 text-sm">
                            {t('property:comparison.feature')}
                        </th>
                        {properties.map(p => (
                            <th key={p.id} className="p-4 min-w-[200px] align-top">
                                <CompareModalImage property={p} />
                                <CompareActions property={p} {...actions} />
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map(row => (
                        <tr key={row.label} className="border-b border-neutral-100 group transition-colors hover:bg-neutral-50">
                            <td className="p-4 font-semibold text-neutral-600 sticky left-0 bg-white group-hover:bg-neutral-50 z-10 text-sm">
                                {row.label}
                            </td>
                            {properties.map(p => {
                                const value = p[row.key];
                                const displayValue = row.format(p);
                                const isBest = isBestValue(value, row.bestValue);
                                const isArray = Array.isArray(displayValue);

                                if (isArray) {
                                    return (
                                        <td key={p.id} className="p-4 text-sm align-top text-neutral-700">
                                            {(displayValue as string[]).length > 0 ? (
                                                <ul className="space-y-1">
                                                    {(displayValue as string[]).map((item, i) => (
                                                        <li key={i} className="flex items-center gap-1.5">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-neutral-300 flex-shrink-0" />
                                                            {item}
                                                        </li>
                                                    ))}
                                                </ul>
                                            ) : (
                                                <span className="text-neutral-400">-</span>
                                            )}
                                        </td>
                                    );
                                }

                                return (
                                    <td
                                        key={p.id}
                                        className={`p-4 text-center align-middle text-sm ${isBest ? 'bg-emerald-50' : ''}`}
                                    >
                                        <span className={isBest ? 'text-emerald-700 font-bold' : 'text-neutral-800'}>
                                            {displayValue ?? '-'}
                                        </span>
                                        {isBest && <BestBadge />}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default CompareTable;
