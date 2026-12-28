import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/shared/components/ui/Button';
import { SoftIcon } from '@/src/shared/illustrations';
import type { Hiding } from '../../domain/plan';
import { usePlanDate } from '../hooks/usePlanDate';
import KeepListingsDialog from './KeepListingsDialog';

/** After a plan ended: how many listings will be hidden, when, and choosing the ones that stay. */
const HidingNotice: React.FC<{ hiding: Hiding }> = ({ hiding }) => {
  const { t } = useTranslation(['myPlan']);
  const planDate = usePlanDate();
  const [choosing, setChoosing] = useState(false);
  return (
    <section aria-labelledby="hiding-notice" className="rounded-xl border border-amber-300 bg-amber-50 p-4 shadow-sm sm:p-5">
      <div className="flex items-start gap-3">
        <SoftIcon name="warning" className="h-9 w-9 flex-shrink-0" />
        <div className="min-w-0">
          <h3 id="hiding-notice" className="font-semibold text-neutral-900">{t('myPlan:hiding.title', { defaultValue: 'Only {{limit}} listings stay online after {{date}}', limit: hiding.limit, date: planDate(hiding.hideOn) })}</h3>
          <p className="mt-1 text-sm text-neutral-700">
            {t('myPlan:hiding.text', { defaultValue: 'Your plan has ended. Online now: {{online}}. To be hidden: {{toHide}}. Nothing is deleted: they come back when you have a plan again.', online: hiding.online, toHide: hiding.toHide })}
          </p>
          {hiding.counts === 'private' && <p className="mt-1 text-sm text-neutral-700">{t('myPlan:hiding.privateOnly', 'The listings of your agency stay online.')}</p>}
        </div>
      </div>
      <Button onClick={() => setChoosing(true)} className="mt-4 w-full sm:min-h-[44px] sm:w-auto">
        {hiding.keep.length > 0 ? t('myPlan:hiding.change', 'Change my choice') : t('myPlan:hiding.choose', 'Choose what stays online')}
      </Button>
      {choosing && <KeepListingsDialog hiding={hiding} onClose={() => setChoosing(false)} />}
    </section>
  );
};

export default HidingNotice;
