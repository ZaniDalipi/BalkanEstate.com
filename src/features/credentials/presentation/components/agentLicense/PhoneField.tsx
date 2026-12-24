import React from 'react';
import { useTranslation } from 'react-i18next';
import { Phone } from 'lucide-react';
import { ALL_PHONE_COUNTRY_CODES, BALKAN_PHONE_CODES, getPhonePlaceholder } from '@/src/shared/constants/phoneCountryCodes';
import type { AgentLicenseForm } from '../../hooks/useAgentLicenseForm';
import ModalField from './ModalField';

/** The phone number, with its country code; always required. */
const PhoneField: React.FC<{ form: AgentLicenseForm; hint: string; autoFocus?: boolean }> = ({ form, hint, autoFocus }) => {
  const { t } = useTranslation(['modals']);
  const { phoneCountryCode, phone } = form.input;
  return (
    <ModalField id="phone" label={t('modals:agentLicense.phoneNumber', 'Phone Number')} icon={<Phone className="w-3 h-3" />} required hint={hint}>
      <div className="flex items-center rounded-lg border border-gray-200 bg-white focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-400 transition-all">
        <select
          value={phoneCountryCode}
          onChange={(e) => form.setPhoneCountryCode(e.target.value)}
          disabled={form.isSubmitting}
          aria-label={t('modals:agentLicense.phoneNumber', 'Phone Number')}
          className="bg-transparent text-sm text-gray-700 font-medium pl-3 pr-1 py-2.5 border-none focus:outline-none focus:ring-0 cursor-pointer"
        >
          {ALL_PHONE_COUNTRY_CODES.map((cc, i) => (
            <React.Fragment key={`${cc.country}-${cc.code}`}>
              {i === BALKAN_PHONE_CODES.length && <option disabled>──────────</option>}
              <option value={cc.code}>{cc.flag} {cc.code}</option>
            </React.Fragment>
          ))}
        </select>
        <div className="w-px h-5 bg-gray-200 flex-shrink-0" />
        <input
          type="tel"
          id="phone"
          value={phone}
          onChange={(e) => form.setPhone(e.target.value)}
          disabled={form.isSubmitting}
          placeholder={getPhonePlaceholder(phoneCountryCode)}
          className="flex-1 bg-transparent text-sm text-gray-900 px-3 py-2.5 border-none focus:outline-none focus:ring-0 placeholder:text-gray-300"
          autoFocus={autoFocus}
          required
        />
      </div>
    </ModalField>
  );
};

export default PhoneField;
