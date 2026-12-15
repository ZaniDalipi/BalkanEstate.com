import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ReferralView } from '../../../data/referralApi';

/** Seller contact, shown only after acceptance and only as consented. Plain text, never HTML. */
export const ContactBlock: React.FC<{ contact: NonNullable<ReferralView['contact']> }> = ({ contact: c }) => {
  const { t } = useTranslation('valuation');
  return (
    <div className="mt-3 rounded-2xl bg-emerald-50/70 p-3 text-sm ring-1 ring-emerald-100">
      <p className="font-semibold text-emerald-900">{c.fullName}</p>
      {c.email && <p><a className="text-primary underline-offset-2 hover:underline" href={`mailto:${c.email}`}>{c.email}</a></p>}
      {c.phone && <p><a className="text-primary underline-offset-2 hover:underline" href={`tel:${c.phone}`}>{c.phone}</a></p>}
      <p className="text-xs text-emerald-900/80">{[c.method, c.time, c.language].filter(Boolean).join(' · ')}</p>
      {c.exactAddress && <p className="mt-1 text-xs text-emerald-900">{t('v2.opportunities.address', 'Address')}: {c.exactAddress}</p>}
      {c.message && <p className="mt-2 whitespace-pre-line text-neutral-700">{c.message}</p>}
    </div>
  );
};
