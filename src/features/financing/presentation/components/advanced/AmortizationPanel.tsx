import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ChipGroup from '../inputs/ChipGroup';
import ScheduleChart from './ScheduleChart';
import ScheduleTable from './ScheduleTable';
import { Note } from './Figure';
import { summarizeByYear } from '../../../domain/scheduleSummary';
import { useSchedule } from '../../hooks/useSchedule';
import { useCsvDownload } from '../../hooks/useCsvDownload';
import { useRefreshing } from '@/src/shared/hooks/useRefreshing';
import type { PanelProps } from './panelTypes';

type View = 'annual' | 'monthly';

function parseStart(value: string): { year: number; month: number } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(value);
  return m ? { year: Number(m[1]), month: Number(m[2]) } : null;
}

/** Where every payment goes: yearly by default, month by month on request. */
const AmortizationPanel: React.FC<PanelProps> = ({ model, fmt, advanced }) => {
  const { t } = useTranslation('calculators');
  const [view, setView] = useState<View>('annual');
  const [startText, setStartText] = useState('');
  const { schedule, withExtras } = useSchedule(model, advanced);
  const years = useMemo(() => summarizeByYear(schedule.rows), [schedule]);
  const start = parseStart(startText);
  const download = useCsvDownload(schedule.rows, start);
  const refreshing = useRefreshing(view);
  return (
    <div className="space-y-3">
      <p className="text-sm text-neutral-800">
        {t('financing.schedule.count', { count: schedule.rows.length, defaultValue: '{{count}} monthly payments' })}
        {withExtras && ` · ${t('financing.schedule.withExtras', { defaultValue: 'including your extra payments' })}`}
      </p>
      <ScheduleChart years={years} fmt={fmt} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <ChipGroup<View>
          label={t('financing.schedule.view', { defaultValue: 'Schedule view' })}
          selected={view}
          onSelect={setView}
          options={[
            { value: 'annual', label: t('financing.schedule.annual', { defaultValue: 'By year' }) },
            { value: 'monthly', label: t('financing.schedule.monthly', { defaultValue: 'By month' }) },
          ]}
        />
        <label className="text-sm font-semibold text-neutral-800">
          {t('financing.schedule.start', { defaultValue: 'First payment (optional)' })}
          <input
            type="month"
            value={startText}
            onChange={(e) => setStartText(e.target.value)}
            className="mt-1 block min-h-[44px] rounded-xl border border-neutral-300 bg-white px-3 text-base text-neutral-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          />
        </label>
        <button
          type="button"
          onClick={() => download(t)}
          className="min-h-[44px] rounded-full border border-primary px-4 text-sm font-semibold text-primary hover:bg-primary/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          {t('financing.schedule.csv', { defaultValue: 'Download CSV (EUR)' })}
        </button>
      </div>
      {refreshing
        ? <div aria-hidden="true" className="h-64 rounded-2xl bg-neutral-200 animate-shimmer" />
        : <ScheduleTable view={view} rows={schedule.rows} years={years} start={start} fmt={fmt} />}
      <Note>{t('financing.schedule.note', { defaultValue: 'Amounts are estimates in euros. The last payment is adjusted so the loan ends exactly at zero.' })}</Note>
    </div>
  );
};

export default AmortizationPanel;
