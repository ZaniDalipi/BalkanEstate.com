import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Gender } from '../../domain/accountUser';
import { CHOICE_OFF } from './profileStyles';

const GENDERS: readonly Gender[] = ['male', 'female', 'other'];

/** Male / female / other; none chosen reads as male. */
const GenderSection: React.FC<{ gender?: Gender; onChange: (g: Gender) => void }> = ({ gender, onChange }) => {
  const { t } = useTranslation(['account']);
  return (
    <fieldset className="border-t border-white/30 pt-6">
      <legend className="block text-sm font-medium text-neutral-600 mb-3">{t('profile.gender', 'Gender')}</legend>
      <div className="flex gap-3 flex-wrap">
        {GENDERS.map(g => {
          const on = (gender || 'male') === g;
          return (
            <button
              key={g}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(g)}
              className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all border backdrop-blur-sm ${
                on ? 'bg-primary/80 text-white border-primary/30 shadow-lg shadow-primary/20' : `text-neutral-700 ${CHOICE_OFF}`}`}
            >
              {t(`profile.gender_${g}`, g.charAt(0).toUpperCase() + g.slice(1))}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
};

export default GenderSection;
