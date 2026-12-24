import React from 'react';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { Button } from '@/src/features/developments/presentation/components/ui/button';
import type { FollowFilters } from '../../../../domain/types';
import { FOLLOW_PREF_KEYS } from '../../../../domain/followForm';
import { NumRange } from './NumRange';
import type { FollowForm } from './useFollowForm';

interface FollowPrefsFormProps {
  form: FollowForm;
  isSaving: boolean;
}

/** The three filter ranges: label key, then the min and max filter fields. */
const RANGES: { label: (t: (k: string) => string) => string; min: keyof FollowFilters; max: keyof FollowFilters }[] = [
  { label: (t) => t('unit.beds'), min: 'minBeds', max: 'maxBeds' },
  { label: (t) => t('unit.price'), min: 'minPrice', max: 'maxPrice' },
  { label: (t) => `${t('unit.area')} (m²)`, min: 'minArea', max: 'maxArea' },
];

/** A follower's alert preferences and match filters, with the save button and its messages. */
export const FollowPrefsForm: React.FC<FollowPrefsFormProps> = ({ form, isSaving }) => {
  const { t } = useTranslation('developments');
  const { prefs, filters, error, saved, onSave, setPref, setFilter } = form;

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-foreground">{t('follow.prefsHeading')}</legend>
        <div className="space-y-1.5">
          {FOLLOW_PREF_KEYS.map((key) => (
            <label key={key} className="flex items-center gap-2 text-sm text-foreground">
              <input type="checkbox" checked={prefs[key]} onChange={(e) => setPref(key, e.target.checked)} />
              {t(`follow.prefs.${key}`)}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-foreground">{t('follow.filtersHeading')}</legend>
        <div className="grid grid-cols-2 gap-3">
          {RANGES.map(({ label, min, max }) => (
            <NumRange
              key={min}
              label={label(t)}
              minValue={filters[min]}
              maxValue={filters[max]}
              onMin={(v) => setFilter(min, v)}
              onMax={(v) => setFilter(max, v)}
              t={t}
            />
          ))}
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      {saved && !error && (
        <p className="flex items-center gap-1 text-sm text-green-700 dark:text-green-400">
          <Check className="h-4 w-4" aria-hidden="true" />
          {t('follow.saved')}
        </p>
      )}

      <Button onClick={() => onSave()} disabled={isSaving}>
        {t('follow.savePrefs')}
      </Button>
    </div>
  );
};
