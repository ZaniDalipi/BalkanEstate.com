import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ConsultationDraft } from '../../../domain/consultationForm';

type ConsentKey = 'shareProperty' | 'shareContact' | 'shareExactAddress' | 'marketing';
const TEXT: Record<ConsentKey, string> = {
  shareProperty: 'Share my property details and this estimate with the professionals I selected (required).',
  shareContact: 'Share my name and contact details with them once they accept my request (required).',
  shareExactAddress: 'Also share my exact address (optional).',
  marketing: 'Send me BalkanEstate news and market updates (optional, separate from this request).',
};

/** Every box starts unticked; marketing is separate from the consultation. */
export const ConsentFields: React.FC<{ draft: ConsultationDraft; update: (p: Partial<ConsultationDraft>) => void; errorField?: string; errorText?: string }> = ({ draft, update, errorField, errorText }) => {
  const { t } = useTranslation('valuation');
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold text-neutral-800">{t('v2.lead.consentTitle', 'Your permissions')}</legend>
      {(Object.keys(TEXT) as ConsentKey[]).map((k) => (
        <div key={k}>
          <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl p-2 hover:bg-white/60">
            <input type="checkbox" checked={draft[k]} onChange={(e) => update({ [k]: e.target.checked } as Partial<ConsultationDraft>)}
              className="mt-0.5 h-5 w-5 flex-shrink-0 rounded border-slate-300 text-primary focus:ring-primary/50" aria-invalid={errorField === k} />
            <span className="text-sm leading-snug text-neutral-700">{t(`v2.lead.consent.${k}`, TEXT[k])}</span>
          </label>
          {errorField === k && errorText && <p role="alert" className="pl-10 text-xs font-medium text-red-600">{errorText}</p>}
        </div>
      ))}
      <p className="text-xs text-neutral-500">{t('v2.lead.withdrawNote', 'You can withdraw your request at any time; we then stop sharing your details and delete your contact information from it.')}</p>
    </fieldset>
  );
};
