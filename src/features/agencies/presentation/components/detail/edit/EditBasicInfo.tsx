import React from 'react';
import PhoneInput from '@/src/shared/components/ui/PhoneInput';
import { DESCRIPTION_MAX, DESCRIPTION_WARN } from '../../../../domain/agencyEditForm';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import { Field, INPUT, SectionTitle, TextInput, type EditSectionProps } from './editFields';

/** Name, description (with its length counter), email, phone, website and years in business. */
const EditBasicInfo: React.FC<EditSectionProps> = ({ form, setForm }) => {
  const t = useAgencyT();
  const required = t('agencyDetails:common.required', '*');
  const nearLimit = form.description.length > DESCRIPTION_WARN;
  return (
    <div className="space-y-4">
      <SectionTitle dot="bg-primary">{t('agencyDetails:editModal.basicInfo')}</SectionTitle>
      <Field label={<>{t('agencyDetails:editModal.agencyName')} {required}</>}>
        <TextInput form={form} setForm={setForm} field="name" required />
      </Field>
      <Field label={t('agencyDetails:editModal.description')}>
        <textarea
          value={form.description}
          onChange={e => { const value = e.target.value; if (value.length <= DESCRIPTION_MAX) setForm(prev => ({ ...prev, description: value })); }}
          className={`w-full px-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors text-sm resize-none ${nearLimit ? 'border-amber-300' : 'border-slate-200'}`}
          rows={4}
          placeholder={t('agencies:ui.agencyDetailPage.tellClientsAboutYourAgency', 'Tell clients about your agency...')}
        />
        <div className="flex justify-between mt-1">
          <p className="text-xs text-slate-400">{t('agencyDetails:editModal.descriptionHint', 'Use line breaks to separate paragraphs')}</p>
          <span className={`text-xs ${nearLimit ? 'text-amber-500 font-medium' : 'text-slate-400'}`}>{form.description.length}/5,000</span>
        </div>
      </Field>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label={<>{t('agencyDetails:editModal.email')} {required}</>}>
          <TextInput form={form} setForm={setForm} field="email" type="email" required />
        </Field>
        <Field label={<>{t('agencyDetails:editModal.phone')} {required}</>}>
          <PhoneInput value={form.phone || ''} onChange={v => setForm(prev => ({ ...prev, phone: v }))} required />
        </Field>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label={t('agencyDetails:editModal.website')}>
          <TextInput form={form} setForm={setForm} field="website" type="url" placeholder="https://example.com" />
        </Field>
        <Field label={t('agencyDetails:editModal.yearsInBusiness')}>
          <input
            type="number" min="0" value={form.yearsInBusiness} className={INPUT}
            onChange={e => { const years = Number(e.target.value); setForm(prev => ({ ...prev, yearsInBusiness: years })); }}
          />
        </Field>
      </div>
    </div>
  );
};

export default EditBasicInfo;
