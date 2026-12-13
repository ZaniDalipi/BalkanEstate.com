import React from 'react';

interface NumRangeProps {
  label: string;
  minValue?: number;
  maxValue?: number;
  onMin: (v: string) => void;
  onMax: (v: string) => void;
  t: (k: string) => string;
}

const INPUT = 'min-h-[36px] w-full rounded-lg border border-input bg-background px-2 text-sm';

/** A min–max pair of number inputs under one label. */
export const NumRange: React.FC<NumRangeProps> = ({ label, minValue, maxValue, onMin, onMax, t }) => (
  <div className="col-span-2 sm:col-span-1">
    <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
    <div className="flex items-center gap-1.5">
      <input
        type="number"
        min={0}
        inputMode="numeric"
        placeholder={t('follow.min')}
        value={minValue ?? ''}
        onChange={(e) => onMin(e.target.value)}
        className={INPUT}
      />
      <span className="text-muted-foreground">–</span>
      <input
        type="number"
        min={0}
        inputMode="numeric"
        placeholder={t('follow.max')}
        value={maxValue ?? ''}
        onChange={(e) => onMax(e.target.value)}
        className={INPUT}
      />
    </div>
  </div>
);
