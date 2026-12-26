import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';

export interface HeatmapRow {
  key: string;
  name: string;
  detail?: string;
  count: number;
}

interface Props {
  title: string;
  rows: HeatmapRow[];
  /** What is counted, such as "views". */
  unit: string;
  empty: string;
}

/** One card of the heatmap: names with how often, the most first, each with a bar to compare them. */
const HeatmapList: React.FC<Props> = ({ title, rows, unit, empty }) => {
  const most = Math.max(1, ...rows.map(({ count }) => count));
  return (
    <section className="min-w-0 rounded-xl bg-white p-4 shadow-sm sm:p-6">
      <h3 className="mb-4 text-lg font-semibold text-gray-900">{title}</h3>
      {rows.length === 0 ? (
        <div className="py-8 text-center text-gray-500">
          <SoftIcon name="clock" className="mx-auto mb-2 h-8 w-8" />
          <p className="text-sm">{empty}</p>
        </div>
      ) : (
        <ol className="space-y-2">
          {rows.map(({ key, name, detail, count }) => (
            <li key={key} className="relative flex items-center gap-3 overflow-hidden rounded-lg bg-gray-50 p-3">
              <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-blue-100/70" style={{ width: `${(count / most) * 100}%` }} />
              <div className="relative min-w-0 flex-1">
                <p className="break-words text-sm font-medium text-gray-900">{name}</p>
                {detail && <p className="break-words text-xs text-gray-600">{detail}</p>}
              </div>
              <p className="relative flex-shrink-0 text-right">
                <span className="block text-lg font-bold text-blue-700">{count.toLocaleString()}</span>
                <span className="block text-xs text-gray-600">{unit}</span>
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
};

export default HeatmapList;
