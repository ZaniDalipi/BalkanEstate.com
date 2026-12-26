import React from 'react';
import { useTranslation } from 'react-i18next';
import PhoneInput from '@/src/shared/components/ui/PhoneInput';
import type { useVisitorDetails } from '../hooks/useVisitorDetails';

const LABEL = 'block text-xs font-medium text-neutral-600 mb-1';
const field = (error?: string) => `w-full min-h-[44px] px-3 py-2.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all ${error ? 'border-red-300 bg-red-50' : 'border-neutral-200'}`;

const FieldError: React.FC<{ id: string; text?: string }> = ({ id, text }) =>
  text ? <p id={id} role="alert" className="mt-1 text-xs text-red-600">{text}</p> : null;

/** Step 2 of asking for a viewing: who comes, and how the owner reaches them. */
const VisitorDetailsStep: React.FC<Pick<ReturnType<typeof useVisitorDetails>, 'details' | 'errors' | 'change' | 'checkPhone'>> = ({ details, errors, change, checkPhone }) => {
  const { t } = useTranslation(['rental']);
  const optional = <span className="text-neutral-500">({t('rental:viewing.optional', 'optional')})</span>;
  const required = <span className="text-red-500" aria-hidden="true">*</span>;

  return (
    <div className="space-y-4">
      <p className="text-sm text-neutral-500">{t('rental:viewing.enterDetails', 'Enter your contact details so the owner can confirm.')}</p>
      <div>
        <label htmlFor="visitor-name" className={LABEL}>{t('rental:viewing.name', 'Full Name')} {required}</label>
        <input id="visitor-name" type="text" autoComplete="name" value={details.name} onChange={(e) => change('name', e.target.value)}
          aria-invalid={!!errors.name} aria-describedby={errors.name && 'visitor-name-error'} className={field(errors.name)} placeholder={t('rental:viewing.placeholders.name', 'John Doe')} />
        <FieldError id="visitor-name-error" text={errors.name} />
      </div>
      <div>
        <label htmlFor="visitor-email" className={LABEL}>{t('rental:viewing.email', 'Email')} {required}</label>
        <input id="visitor-email" type="email" autoComplete="email" value={details.email} onChange={(e) => change('email', e.target.value)}
          aria-invalid={!!errors.email} aria-describedby={errors.email && 'visitor-email-error'} className={field(errors.email)} placeholder={t('rental:viewing.placeholders.email', 'john@example.com')} />
        <FieldError id="visitor-email-error" text={errors.email} />
      </div>
      <div onBlur={checkPhone}>
        <label htmlFor="visitor-phone" className={LABEL}>{t('rental:viewing.phone', 'Phone')} {optional}</label>
        <PhoneInput id="visitor-phone" value={details.phone} onChange={(value) => change('phone', value)} error={errors.phone} />
        <FieldError id="visitor-phone-error" text={errors.phone} />
      </div>
      <div>
        <label htmlFor="visitor-message" className={LABEL}>{t('rental:viewing.message', 'Message')} {optional}</label>
        <textarea id="visitor-message" value={details.message} onChange={(e) => change('message', e.target.value)} rows={3} maxLength={2000}
          className={`${field()} resize-none`} placeholder={t('rental:viewing.messagePlaceholder', 'Any questions or preferences...')} />
      </div>
    </div>
  );
};

export default VisitorDetailsStep;
