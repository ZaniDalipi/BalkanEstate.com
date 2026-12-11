import React from 'react';
import { useTranslation } from 'react-i18next';
import type { HistoryForm } from '../../../domain/rentalHistory';
import type { RentalHistoryState } from '../../hooks/history/useRentalHistory';

const INPUT = 'block w-full text-sm bg-white border border-neutral-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors';
const LABEL = 'block text-xs font-medium text-neutral-600 mb-1';

/** The owner's form for a past let. */
const HistoryAddForm: React.FC<{ h: RentalHistoryState }> = ({ h }) => {
  const { t } = useTranslation(['rental', 'common']);
  const field = (key: keyof HistoryForm) => ({
    value: h.form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => h.setField(key, e.target.value),
  });
  return (
    <div className="mb-5 p-4 bg-neutral-50 rounded-lg border border-neutral-200">
      <h4 className="text-sm font-semibold text-neutral-700 mb-3">{t('rental:history.addPastRental')}</h4>
      <div className="grid grid-cols-2 gap-3 mb-3">
        <div>
          <label className={LABEL}>{t('rental:history.startDate')}</label>
          <input type="date" {...field('startDate')} className={INPUT} />
        </div>
        <div>
          <label className={LABEL}>{t('rental:history.endDate')}</label>
          <input type="date" {...field('endDate')} className={INPUT} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 mb-3">
        <div>
          <label className={LABEL}>{t('rental:history.monthlyRent')}</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-neutral-400">{h.currencySymbol}</span>
            <input type="number" placeholder="0" {...field('monthlyRent')} className={`${INPUT} pl-7`} />
          </div>
        </div>
        <div>
          <label className={LABEL}>{t('rental:history.tenantName')}</label>
          <input type="text" placeholder={t('rental:history.optional')} {...field('tenantName')} className={INPUT} />
        </div>
      </div>
      <div className="mb-3">
        <label className={LABEL}>{t('rental:history.notes')}</label>
        <input type="text" placeholder={t('rental:history.optional')} {...field('notes')} className={INPUT} />
      </div>
      <div className="flex gap-2 justify-end">
        <button onClick={() => h.setShowAddForm(false)} className="text-sm text-neutral-500 hover:text-neutral-700 px-3 py-1.5 transition-colors">
          {t('common:cancel')}
        </button>
        <button
          onClick={h.addEntry}
          disabled={h.isSubmitting || !h.canSave}
          className="text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-neutral-300 px-4 py-1.5 rounded-lg transition-colors"
        >
          {h.isSubmitting ? t('common:saving') : t('rental:history.save')}
        </button>
      </div>
    </div>
  );
};

export default HistoryAddForm;
