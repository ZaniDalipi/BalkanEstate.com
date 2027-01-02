import React, { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ALL_PHONE_COUNTRY_CODES, BALKAN_PHONE_CODES, formatPhoneNumber, getPhonePlaceholder } from '@/constants/phoneCountryCodes';
import { buildFullPhone, exceededPhoneLimit, parsePhoneValue, typedPhone, usePhoneCountry, usePhoneProblem } from '@/src/shared/phone';

interface PhoneInputProps {
  value: string; // E.164 full phone, e.g. "+38971234567" or ""
  onChange: (fullPhone: string) => void;
  /** The form's own reason; the form shows it. Without one the field checks the number and shows the reason itself. */
  error?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  /** Lets a caller's own `<label htmlFor>` associate with the number field. */
  id?: string;
  /** "glass" (sign-in window) or "bordered" (every other form) */
  variant?: 'glass' | 'bordered';
  /** Dial code to start with while the field is empty (e.g. '+355'); otherwise where the visitor seems to be. */
  defaultCountryCode?: string;
  /** The id of a text that belongs to the field, such as a hint or the form's own reason. */
  describedBy?: string;
}

const WRAPPER = {
  glass: {
    base: 'rounded-2xl border-2 bg-white/50 backdrop-blur-sm duration-300',
    right: 'border-neutral-300/70 hover:border-neutral-300 focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10',
    wrong: 'border-red-300 focus-within:border-red-400 focus-within:ring-4 focus-within:ring-red-100',
  },
  bordered: {
    base: 'rounded-lg border bg-white',
    right: 'border-gray-200 focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-400',
    wrong: 'border-red-400 focus-within:ring-2 focus-within:ring-red-200',
  },
} as const;
const SELECT = {
  glass: 'pl-4 py-4 compact:h-11 compact:py-0 text-neutral-700 hover:text-neutral-900',
  bordered: 'pl-3 py-2.5 text-gray-700 hover:text-gray-900',
} as const;
const INPUT = {
  glass: 'py-4 compact:h-11 compact:py-0 text-base text-neutral-900 placeholder:text-neutral-500',
  bordered: 'py-2.5 text-sm text-gray-900 placeholder:text-gray-300',
} as const;

const firstWrongField = (form: HTMLFormElement | null): Element | undefined =>
  Array.from(form?.elements ?? []).find((field) => field instanceof HTMLInputElement && !field.validity.valid);

/**
 * A phone number with its country. It says itself what is wrong: a digit too many at once, the rest when the field is
 * left or the form is sent, and a form that checks its fields is not sent until it is right.
 */
const PhoneInput: React.FC<PhoneInputProps> = ({
  value, onChange, error, disabled = false, required = false, className = '', variant = 'bordered', defaultCountryCode, id, describedBy,
}) => {
  const { t } = useTranslation();
  const problemOf = usePhoneProblem();
  const { country, choose, keep } = usePhoneCountry(value, defaultCountryCode);
  const [wasLeft, setWasLeft] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const reasonId = useId();

  const { localDigits } = parsePhoneValue(value);
  const problem = disabled ? null : problemOf(value, required);
  const ownReason = !error && (wasLeft || exceededPhoneLimit(country, localDigits) !== null) ? problem : null;
  const isWrong = Boolean(error || ownReason);

  useEffect(() => { inputRef.current?.setCustomValidity(problem ?? ''); }, [problem]);

  // Also in forms that do not use the browser's own check.
  useEffect(() => {
    const form = inputRef.current?.form;
    const show = (): void => setWasLeft(true);
    form?.addEventListener('submit', show, true);
    return () => form?.removeEventListener('submit', show, true);
  }, []);

  const changeCountry = (code: string): void => {
    choose(code);
    if (localDigits) onChange(buildFullPhone(code, localDigits));
  };
  const changeNumber = (typed: string): void => {
    const { countryCode, fullPhone } = typedPhone(country, typed);
    if (countryCode === country) keep(); else choose(countryCode);
    onChange(fullPhone);
  };
  const showInPlace = (event: React.FormEvent<HTMLInputElement>): void => {
    event.preventDefault();
    setWasLeft(true);
    if (firstWrongField(event.currentTarget.form) === event.currentTarget) event.currentTarget.focus();
  };

  return (
    <>
      <div className={`flex w-full items-center overflow-hidden transition-all ${WRAPPER[variant].base} ${WRAPPER[variant][isWrong ? 'wrong' : 'right']} ${className}`}>
        <select
          value={country}
          onChange={(event) => { if (event.target.value) changeCountry(event.target.value); }}
          disabled={disabled}
          className={`flex-shrink-0 cursor-pointer border-none bg-transparent pr-2 text-sm font-medium transition-colors focus:outline-none focus:ring-0 ${SELECT[variant]}`}
          aria-label={t('common:ui.phoneInput.countryCode', 'Country code')}
        >
          {ALL_PHONE_COUNTRY_CODES.map((cc, i) => (
            <React.Fragment key={`${cc.country}-${cc.code}`}>
              {i === BALKAN_PHONE_CODES.length && <option disabled>──────────</option>}
              <option value={cc.code}>{cc.flag} {cc.code}</option>
            </React.Fragment>
          ))}
        </select>
        <div className="h-5 w-px flex-shrink-0 bg-neutral-300/60" />
        <input
          ref={inputRef}
          id={id}
          type="tel"
          value={formatPhoneNumber(country, localDigits)}
          onChange={(event) => changeNumber(event.target.value)}
          onBlur={() => setWasLeft(true)}
          onInvalid={showInPlace}
          disabled={disabled}
          required={required}
          placeholder={getPhonePlaceholder(country)}
          className={`w-0 min-w-0 flex-1 border-none bg-transparent px-3 focus:outline-none focus:ring-0 ${INPUT[variant]}`}
          autoComplete="tel-national"
          aria-label={id ? undefined : t('common:ui.phoneInput.phoneNumber', 'Phone number')}
          aria-invalid={isWrong}
          aria-describedby={[ownReason && reasonId, describedBy].filter(Boolean).join(' ') || undefined}
        />
      </div>
      {ownReason && <p id={reasonId} role="alert" className="mt-1.5 text-sm text-red-600">{ownReason}</p>}
    </>
  );
};

export default PhoneInput;
