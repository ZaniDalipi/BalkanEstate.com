import React from 'react';
import { motion } from 'framer-motion';
import { comparisonBarPct, formatEurPerSqm } from '../../../domain/marketReference';

interface ComparisonRowProps {
  label: string;
  value: number;
  max: number;
  color: string;
}

/** One labelled €/m² bar, sized against the larger of the two compared figures. */
const ComparisonRow: React.FC<ComparisonRowProps> = ({ label, value, max, color }) => (
  <div>
    <div className="flex items-center justify-between text-[11px] mb-1">
      <span className="text-neutral-600 font-medium">{label}</span>
      <span className="text-neutral-800 font-bold tabular-nums">{formatEurPerSqm(value)}/m²</span>
    </div>
    <div className="h-2.5 rounded-full bg-neutral-100 overflow-hidden">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${comparisonBarPct(value, max)}%` }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
      />
    </div>
  </div>
);

export default ComparisonRow;
