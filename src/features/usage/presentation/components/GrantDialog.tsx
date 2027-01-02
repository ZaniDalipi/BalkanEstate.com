import React, { useId, useState } from 'react';
import { FormDialog } from '@/src/features/invoices/presentation/components/FormDialog';
import { Input } from '@/src/shared/components/ui/Input';
import { COUPON_TIERS, type CouponTier, type LimitRequest } from '../../domain/limitRequest';
import { readWanted } from '../../domain/usage';
import { useAnswerRequest } from '../hooks/useLimitRequests';
import { useRequestTexts } from '../hooks/useRequestTexts';

const TIERS: Record<CouponTier, string> = { highlight: 'Highlight', premium: 'Premium', featured: 'Featured' };

interface Props { request: LimitRequest; who: string; onClose: () => void }

/** How many to add, on top of what the plan gives. */
export const GrantDialog: React.FC<Props> = ({ request, who, onClose }) => {
  const { t, refusal, day, nameOf } = useRequestTexts();
  const tierId = useId();
  const [amount, setAmount] = useState(request.wanted ? String(request.wanted) : '');
  const [tier, setTier] = useState<CouponTier>('highlight');
  const [isWrong, setIsWrong] = useState(false);
  const { mutate, isPending, error } = useAnswerRequest(request.id);
  const isCoupons = request.name === 'promotion_coupons';
  const until = request.now?.renewsAt;

  const save = () => {
    const read = readWanted(amount);
    if (read.ok === false || !read.value) { setIsWrong(true); return; }
    mutate({ step: 'grant', body: { amount: read.value, ...(isCoupons ? { tier } : {}) } }, { onSuccess: onClose });
  };

  return (
    <FormDialog title={t('admin:limitRequests.give', 'Add more')} subtitle={`${who} · ${nameOf(request.name)}`} saveLabel={t('admin:limitRequests.save', 'Add them')}
      content={{ amount, tier }} isSending={isPending} failure={error ? refusal(error) : undefined} onSubmit={save} onClose={onClose}>
      <Input label={t('admin:limitRequests.amount', 'How many more?')} inputMode="numeric" maxLength={6} value={amount} disabled={isPending}
        onChange={(event) => { setAmount(event.target.value); setIsWrong(false); }}
        error={isWrong ? t('admin:limitRequests.amountProblem', 'Enter a whole number from 1 to 10000.') : undefined} />
      {isCoupons && (
        <div>
          <label htmlFor={tierId} className="mb-1.5 block text-sm font-medium text-gray-700">{t('admin:limitRequests.tier', 'Which coupons')}</label>
          <select id={tierId} value={tier} disabled={isPending} onChange={(event) => setTier(COUPON_TIERS.find((one) => one === event.target.value) ?? 'highlight')}
            className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 text-base focus:outline-none focus:ring-2 focus:ring-primary/30 sm:text-sm">
            {COUPON_TIERS.map((one) => <option key={one} value={one}>{t(`admin:limitRequests.tiers.${one}`, TIERS[one])}</option>)}
          </select>
        </div>
      )}
      <p className="rounded-xl bg-gray-50 p-3 text-sm text-gray-700">
        {isCoupons ? t('admin:limitRequests.forCoupons', 'They get the codes in a message. Each works once, for 30 days.')
          : until ? t('admin:limitRequests.forNow', { defaultValue: 'They can use them until {{date}}. After that their plan counts again.', date: day(until) })
            : t('admin:limitRequests.forGood', 'They keep them: this does not start again every month.')}
      </p>
    </FormDialog>
  );
};
