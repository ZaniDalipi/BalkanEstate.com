import React from 'react';
import { useTranslation } from 'react-i18next';
import PhoneInput from '@/src/shared/components/ui/PhoneInput';
import type { ConsultationDraft } from '../../../domain/consultationForm';
import { INTENTS, INTENT_LABELS } from '../wizard/IntentStep';
import { FieldShell, SelectField, TextField } from '../wizard/fields';

interface Props { draft: ConsultationDraft; update: (p: Partial<ConsultationDraft>) => void; err: (f: keyof ConsultationDraft) => string | null }

export const ContactFields: React.FC<Props> = ({ draft, update, err }) => {
  const { t } = useTranslation('valuation');
  // What is wrong with a number that was typed is said by the field itself.
  const missingPhone = draft.phone ? null : err('phone');
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField label={t('v2.lead.name', 'Full name')} value={draft.fullName} onChange={(fullName) => update({ fullName })} error={err('fullName')} autoComplete="name" />
      <TextField label={t('v2.lead.email', 'Email')} value={draft.email} onChange={(email) => update({ email })} error={err('email')} autoComplete="email" />
      <FieldShell label={t('v2.lead.phone', 'Phone (optional)')} error={missingPhone}>
        {(id, describedBy) => <PhoneInput id={id} value={draft.phone} onChange={(phone) => update({ phone })} error={missingPhone ?? undefined} describedBy={describedBy} />}
      </FieldShell>
      <SelectField label={t('v2.lead.method', 'Preferred contact method')} value={draft.contactMethod}
        onChange={(v) => update({ contactMethod: v as ConsultationDraft['contactMethod'] })}
        options={(['email', 'phone', 'whatsapp', 'viber'] as const).map((m) => ({ value: m, label: t(`v2.lead.methods.${m}`, { email: 'Email', phone: 'Phone call', whatsapp: 'WhatsApp', viber: 'Viber' }[m]) }))} />
      <SelectField label={t('v2.lead.time', 'Best time to contact')} value={draft.contactTime}
        onChange={(v) => update({ contactTime: v as ConsultationDraft['contactTime'] })}
        options={(['any', 'morning', 'afternoon', 'evening'] as const).map((m) => ({ value: m, label: t(`v2.lead.times.${m}`, { any: 'Any time', morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening' }[m]) }))} />
      <SelectField label={t('v2.lead.timeframe', 'When are you thinking of selling?')} value={draft.timeframe} error={err('timeframe')}
        onChange={(timeframe) => update({ timeframe })}
        options={[{ value: '', label: t('v2.lead.chooseTimeframe', 'Choose…') }, ...INTENTS.map((i) => ({ value: i, label: t(`v2.intents.${i}`, INTENT_LABELS[i]) }))]} />
      <label className="sm:col-span-2">
        <span className="block text-sm font-semibold text-neutral-800">{t('v2.lead.message', 'Message (optional)')}</span>
        <textarea value={draft.message} onChange={(e) => update({ message: e.target.value })} maxLength={1000} rows={3}
          className="mt-1.5 w-full rounded-2xl border-0 bg-white/75 p-3 text-base ring-1 ring-inset ring-slate-900/10 focus:outline-none focus:ring-2 focus:ring-primary/50" />
      </label>
      {/* Honeypot: hidden from people and assistive technology. */}
      <input type="text" name="website" value={draft.website} onChange={(e) => update({ website: e.target.value })} tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
    </div>
  );
};
