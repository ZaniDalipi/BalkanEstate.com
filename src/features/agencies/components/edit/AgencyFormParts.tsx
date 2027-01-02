import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import FormField from '@/src/features/open-houses/components/FormField';
import MapLocationPicker from '@/src/features/seller/components/MapLocationPicker';
import PhoneInput from '@/src/shared/components/ui/PhoneInput';
import { toIntlLocale } from '@/src/shared/utils/intlLocale';
import { DAYS, type AgencyField, type AgencyForm } from '../../utils/agencyForm';

interface PartProps {
  form: AgencyForm;
  errors: Partial<Record<AgencyField, string>>;
  change: (next: Partial<AgencyForm>) => void;
}
const LONGEST = 5000;

export const FormPart: React.FC<{ title: string; dot: string; children: React.ReactNode }> = ({ title, dot, children }) => (
  <section className="space-y-4">
    <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-900"><span className={`h-1.5 w-1.5 rounded-full ${dot}`} />{title}</h3>
    {children}
  </section>
);

/** One line of text of the form. */
const Line: React.FC<PartProps & { name: AgencyField; label: string; required?: boolean } & Pick<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'inputMode' | 'placeholder' | 'maxLength'>> =
  ({ form, errors, change, name, label, required, ...input }) => (
    <FormField label={required ? `${label} *` : label} value={form[name]} onChange={(e) => change({ [name]: e.target.value })} error={errors[name]} {...input} />
  );

export const BasicPart: React.FC<PartProps> = (props) => {
  const { t } = useTranslation(['agencyDetails', 'agencies']);
  const { form, errors, change } = props;
  const id = useId();
  return (
    <FormPart title={t('agencyDetails:editModal.basicInfo', 'Basic Information')} dot="bg-primary">
      <Line {...props} name="name" label={t('agencyDetails:editModal.agencyName', 'Agency Name')} required maxLength={200} />
      <div>
        <label htmlFor={id} className="mb-1 block text-sm font-medium text-neutral-700">{t('agencyDetails:editModal.description', 'Description')}</label>
        <textarea id={id} rows={4} maxLength={LONGEST} value={form.description} onChange={(e) => change({ description: e.target.value })} placeholder={t('agencies:ui.agencyDetailPage.tellClientsAboutYourAgency', 'Tell clients about your agency...')}
          className="w-full resize-y rounded-lg border border-neutral-300 px-3 py-2 text-base text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-500" />
        <div className="flex justify-between gap-3 text-xs text-slate-500">
          <p>{t('agencyDetails:editModal.descriptionHint', 'Use line breaks to separate paragraphs')}</p>
          <span className={form.description.length > LONGEST - 200 ? 'font-medium text-amber-700' : ''}>{form.description.length}/{LONGEST}</span>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Line {...props} name="email" label={t('agencyDetails:editModal.email', 'Email')} required type="email" maxLength={254} />
        <div>
          <label htmlFor={`${id}-phone`} className="mb-1 block text-sm font-medium text-neutral-700">{t('agencyDetails:editModal.phone', 'Phone')} *</label>
          <PhoneInput id={`${id}-phone`} value={form.phone} onChange={(phone) => change({ phone })} error={errors.phone} describedBy={errors.phone ? `${id}-phone-error` : undefined} required />
          {errors.phone && <p id={`${id}-phone-error`} role="alert" className="mt-1 text-xs text-red-600">{errors.phone}</p>}
        </div>
        <Line {...props} name="website" label={t('agencyDetails:editModal.website', 'Website')} type="url" placeholder="https://example.com" />
        <FormField label={t('agencyDetails:editModal.yearsInBusiness', 'Years in Business')} inputMode="numeric" value={form.yearsInBusiness} onChange={(e) => change({ yearsInBusiness: e.target.value.replace(/\D/g, '').slice(0, 3) })} />
      </div>
    </FormPart>
  );
};

export const LocationPart: React.FC<PartProps> = (props) => {
  const { t } = useTranslation(['agencyDetails']);
  const { form, change } = props;
  return (
    <FormPart title={t('agencyDetails:editModal.location', 'Location')} dot="bg-emerald-500">
      <Line {...props} name="address" label={t('agencyDetails:editModal.address', 'Address')} />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Line {...props} name="city" label={t('agencyDetails:editModal.city', 'City')} />
        <Line {...props} name="country" label={t('agencyDetails:editModal.country', 'Country')} />
        <Line {...props} name="zipCode" label={t('agencyDetails:editModal.zipCode', 'Zip Code')} />
      </div>
      <MapLocationPicker title={t('agencyDetails:editModal.location', 'Location')} lat={form.lat || 42} lng={form.lng || 21} address={form.address} country={form.country} city={form.city}
        onLocationChange={(lat, lng) => change({ lat, lng })} onAddressChange={(address) => change({ address })} />
    </FormPart>
  );
};

export const SocialPart: React.FC<PartProps> = (props) => {
  const { t } = useTranslation(['agencyDetails']);
  return (
    <FormPart title={t('agencyDetails:editModal.socialMedia', 'Social Media')} dot="bg-sky-500">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Line {...props} name="facebookUrl" label={t('agencyDetails:editModal.facebookUrl', 'Facebook URL')} type="url" placeholder="https://facebook.com/..." />
        <Line {...props} name="instagramUrl" label={t('agencyDetails:editModal.instagramUrl', 'Instagram URL')} type="url" placeholder="https://instagram.com/..." />
        <Line {...props} name="linkedinUrl" label={t('agencyDetails:editModal.linkedinUrl', 'LinkedIn URL')} type="url" placeholder="https://linkedin.com/..." />
        <Line {...props} name="twitterUrl" label={t('agencyDetails:editModal.twitterUrl', 'Twitter URL')} type="url" placeholder="https://twitter.com/..." />
      </div>
    </FormPart>
  );
};

export const ExpertisePart: React.FC<PartProps> = (props) => {
  const { t } = useTranslation(['agencyDetails']);
  return (
    <FormPart title={t('agencyDetails:editModal.specialtiesCerts', 'Specialties & Certifications')} dot="bg-violet-500">
      <Line {...props} name="specialties" label={t('agencyDetails:editModal.specialtiesLabel', 'Specialties (comma-separated)')} placeholder={t('agencyDetails:editModal.specialtiesPlaceholder', 'Residential, Commercial, Luxury Properties')} />
      <Line {...props} name="certifications" label={t('agencyDetails:editModal.certificationsLabel', 'Certifications (comma-separated)')} placeholder={t('agencyDetails:editModal.certificationsPlaceholder', 'Licensed Real Estate Agency, ISO Certified')} />
      <div>
        <Line {...props} name="languages" label={t('agencyDetails:editModal.languagesLabel', 'Languages Spoken (comma-separated)')} placeholder={t('agencyDetails:editModal.languagesPlaceholder', 'English, Serbian, Croatian, Albanian')} />
        <p className="mt-1 text-xs text-slate-500">{t('agencyDetails:editModal.languagesHint', 'Languages are auto-synced when agents join/leave')}</p>
      </div>
    </FormPart>
  );
};

/** 2024-01-01 was a Monday. */
const dayName = (index: number, language: string): string => new Intl.DateTimeFormat(language, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + index)));

export const HoursPart: React.FC<PartProps> = ({ form, change }) => {
  const { t, i18n } = useTranslation(['agencyDetails', 'agencies']);
  return (
    <FormPart title={t('agencyDetails:editModal.businessHours', 'Business Hours')} dot="bg-amber-500">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {DAYS.map((day, index) => (
          <FormField key={day} label={dayName(index, toIntlLocale(i18n.language))} value={form.businessHours[day]} maxLength={40} placeholder={t('agencies:ui.agencyDetailPage.n9am6pm', '9AM - 6PM')}
            onChange={(e) => change({ businessHours: { ...form.businessHours, [day]: e.target.value } })} />
        ))}
      </div>
    </FormPart>
  );
};
