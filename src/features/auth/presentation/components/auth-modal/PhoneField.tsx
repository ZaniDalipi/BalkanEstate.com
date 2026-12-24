import React from 'react';
import { ALL_PHONE_COUNTRY_CODES, BALKAN_PHONE_CODES, getPhonePlaceholder } from '@/src/shared/constants/phoneCountryCodes';
import ValidationError from './ValidationError';
import type { AuthFields } from '../../hooks/useAuthFields';

/** The sign-up phone number: country code, then the number, formatted as typed. */
const PhoneField: React.FC<{ fields: AuthFields }> = ({ fields }) => {
    const hasError = !!fields.fieldErrors.phone && !!fields.touched.phone;
    return (
        <div className="landscape:col-span-2">
            <div className={`flex items-center rounded-2xl border-2 transition-all duration-300 bg-white/50 backdrop-blur-sm overflow-hidden ${
                hasError
                    ? 'border-red-300 focus-within:border-red-400 focus-within:ring-4 focus-within:ring-red-100'
                    : 'border-white/60 hover:border-white/80 focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10'
            }`}>
                <select
                    value={fields.phoneCountryCode}
                    onChange={(e) => fields.changePhoneCountry(e.target.value)}
                    className="bg-transparent text-sm text-neutral-700 font-medium pl-4 pr-1 py-4 landscape:py-2.5 border-none focus:outline-none focus:ring-0 cursor-pointer max-w-[140px] flex-shrink-0"
                >
                    {ALL_PHONE_COUNTRY_CODES.map((cc, i) => (
                        <React.Fragment key={`${cc.country}-${cc.code}`}>
                            {i === BALKAN_PHONE_CODES.length && (
                                <option disabled>──────────</option>
                            )}
                            <option value={cc.code}>
                                {cc.flag} {cc.code} {cc.country}
                            </option>
                        </React.Fragment>
                    ))}
                </select>
                <div className="w-px h-6 bg-neutral-300/60 flex-shrink-0" />
                <input
                    type="tel"
                    id="phone"
                    value={fields.phoneNumber}
                    onChange={(e) => fields.changePhoneNumber(e.target.value)}
                    onBlur={() => fields.blur('phone')}
                    className="flex-1 min-w-0 bg-transparent text-base landscape:text-sm text-neutral-900 px-3 py-4 landscape:py-2.5 border-none focus:outline-none focus:ring-0 placeholder:text-neutral-400"
                    placeholder={getPhonePlaceholder(fields.phoneCountryCode)}
                    autoComplete="tel-national"
                />
            </div>
            <ValidationError
                message={fields.fieldErrors.phone}
                show={!!fields.touched.phone && !!fields.fieldErrors.phone}
            />
        </div>
    );
};

export default PhoneField;
