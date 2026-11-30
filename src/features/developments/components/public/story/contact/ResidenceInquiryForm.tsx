import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Send } from 'lucide-react';
import type { UnitMixRow } from '../../../../utils/residenceStory';
import { InquiryField } from './InquiryField';
import { useResidenceInquiry } from './useResidenceInquiry';
import { PreferToCall } from './PreferToCall';

interface ResidenceInquiryFormProps {
  slug: string;
  name: string;
  /** The residence's apartment types, offered as "interested in". */
  types: UnitMixRow[];
  /** The sales number, offered under the button for those who would rather talk. */
  phone?: string;
  /** Inside a dialog that has its own title: no card and no heading of its own. */
  bare?: boolean;
}

const INPUT =
  'block w-full rounded-2xl border border-slate-200/80 bg-white/80 px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 aria-[invalid=true]:border-red-500';

/** A chevron for the select, drawn the same in every browser (Safari's own select is flat). */
const CHEVRON = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`;

/** "Ask the sales team": name, email, phone, the type asked about and a message, checked before and after sending. */
export const ResidenceInquiryForm: React.FC<ResidenceInquiryFormProps> = ({ slug, name, types, phone, bare }) => {
  const { t } = useTranslation('developments');
  const form = useResidenceInquiry(
    slug,
    t('story.inquiry.defaultMessage', { name, defaultValue: 'Hello, I am interested in {{name}}. Please send me the price list and the homes that are still available.' })
  );
  const err = (f: Parameters<typeof form.serverErrorFor>[0]) => {
    const key = f === 'bedrooms' ? undefined : form.errors[f];
    return key ? t(`explorer.inquiry.errors.${key}`) : form.serverErrorFor(f);
  };

  if (form.sent) {
    return (
      <div role="status" className="flex items-start gap-3 rounded-3xl bg-white p-6 text-sm text-slate-800 shadow-2xl">
        <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" aria-hidden="true" />
        <div>
          <p>{t('explorer.inquiry.success', 'Thank you — your inquiry was sent. The developer will get back to you soon.')}</p>
          <PreferToCall phone={phone} label={t('story.inquiry.sooner', 'Need an answer sooner?')} />
        </div>
      </div>
    );
  }

  return (
    <form
      noValidate
      aria-labelledby={bare ? undefined : 'inquiry-heading'}
      aria-label={bare ? t('story.inquiry.heading', 'Ask the sales team') : undefined}
      onSubmit={(e) => {
        e.preventDefault();
        form.submit();
      }}
      className={bare ? 'space-y-4' : 'thumb-glass thumb-glass--panel thumb-glass--bright relative space-y-4 rounded-[28px] p-6 sm:p-7'}
    >
      {!bare && <h3 id="inquiry-heading" className="font-display text-2xl font-medium text-slate-900">{t('story.inquiry.heading', 'Ask the sales team')}</h3>}
      <div className="grid gap-4 sm:grid-cols-2">
        <InquiryField id="ri-name" label={t('explorer.inquiry.name', 'Name')} error={err('name')}>
          <input className={INPUT} value={form.values.name} onChange={(e) => form.set('name', e.target.value)} autoComplete="name" maxLength={100} />
        </InquiryField>
        <InquiryField id="ri-phone" label={t('explorer.inquiry.phone', 'Phone (optional)')} error={err('phone')}>
          <input className={INPUT} type="tel" value={form.values.phone} onChange={(e) => form.set('phone', e.target.value)} autoComplete="tel" maxLength={25} />
        </InquiryField>
      </div>
      <InquiryField id="ri-email" label={t('explorer.inquiry.email', 'Email')} error={err('email')}>
        <input className={INPUT} type="email" value={form.values.email} onChange={(e) => form.set('email', e.target.value)} autoComplete="email" maxLength={254} />
      </InquiryField>
      {types.length > 0 && (
        <InquiryField id="ri-bedrooms" label={t('story.inquiry.interest', 'Interested in')} error={err('bedrooms')}>
          <select className={`${INPUT} min-h-[46px] appearance-none bg-[length:16px] bg-[right_0.9rem_center] bg-no-repeat pr-10`} style={{ backgroundImage: CHEVRON }} value={form.values.bedrooms} onChange={(e) => form.set('bedrooms', e.target.value)}>
            <option value="">{t('story.inquiry.anyType', 'Any apartment type')}</option>
            {types.map((r) => (
              <option key={r.beds} value={r.beds}>
                {r.beds === 0 ? t('story.mix.studio', 'Studio') : `${r.beds} ${t('filters.bedrooms', 'Bedrooms')}`}
              </option>
            ))}
          </select>
        </InquiryField>
      )}
      <InquiryField id="ri-message" label={t('explorer.inquiry.message', 'Message')} error={err('message')}>
        <textarea className={`${INPUT} min-h-[120px]`} value={form.values.message} onChange={(e) => form.set('message', e.target.value)} maxLength={2000} />
      </InquiryField>
      {form.formError && (
        <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{form.formError}</p>
      )}
      <button
        type="submit"
        disabled={form.sending}
        className="thumb-glass-tint inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 text-[15px] font-semibold transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60 motion-reduce:transition-none"
      >
        <Send className="h-4 w-4" aria-hidden="true" />
        {form.sending ? t('explorer.inquiry.sending', 'Sending…') : t('explorer.inquiry.submit', 'Send inquiry')}
      </button>
      <PreferToCall phone={phone} label={t('story.inquiry.preferCall', 'Prefer to talk?')} centered />
    </form>
  );
};
