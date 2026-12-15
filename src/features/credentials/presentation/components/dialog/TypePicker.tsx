import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { CREDENTIAL_TYPES, type CredentialType } from '../../../domain/credential';
import { TYPE_STYLE } from '../credentialStyles';
import { LABEL } from './FormField';

/** The kind of credential, as four cards. */
const TypePicker: React.FC<{ value: CredentialType; onChange: (type: CredentialType) => void }> = ({ value, onChange }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div role="group" aria-label={t('profilePage.credentials.form.type', 'Type')}>
      <span className={LABEL.replace('mb-1.5', 'mb-2')}>{t('profilePage.credentials.form.type', 'Type')}</span>
      <div className="grid grid-cols-2 gap-2">
        {CREDENTIAL_TYPES.map((type) => {
          const selected = value === type;
          return (
            <button
              key={type}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(type)}
              className={`flex items-center gap-2.5 p-3 rounded-xl border-2 transition-all text-left ${
                selected ? 'border-current shadow-sm' : 'border-gray-100 hover:border-gray-200 text-gray-500 hover:text-gray-700'
              }`}
            >
              <SoftIcon name={TYPE_STYLE[type].icon} className={`w-8 h-8 flex-shrink-0 ${selected ? '' : 'opacity-60'}`} />
              <span className="text-sm font-semibold capitalize">{type}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default TypePicker;
