import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ListingsLeft } from '@/src/features/my-plan';
import { Button } from '@/src/shared/components/ui/Button';
import type { ListingsOf } from '../../api/listingAmountApi';
import { useListingAmount } from '../../hooks/useListingAmount';
import { EMPTY_LISTING_CHANGE, readListingChange, type ListingChangeProblem } from '../../utils/listingChange';
import ListingChangeFields from './ListingChangeFields';

const PROBLEMS: Record<ListingChangeProblem, string> = {
  nothing: 'Enter how many listings to add, or how many are used.',
  add: 'Enter a whole number, at most 100,000.',
  used: 'Enter a whole number from 0 to 100,000.',
};

/** Listings a user or an agency has now, and adding more. Key it by the id, so the form starts empty for the next one. */
const ListingAmountCard: React.FC<{ of: ListingsOf }> = ({ of }) => {
  const { t } = useTranslation(['admin']);
  const { amount, isLoading, hasFailed, retry, change, isSaving, isSaved, saveError, reset } = useListingAmount(of);
  const [form, setForm] = useState(EMPTY_LISTING_CHANGE);
  const [problem, setProblem] = useState<ListingChangeProblem | null>(null);

  if (isLoading) return <div data-testid="listing-amount-loading" aria-busy="true" className="h-56 animate-shimmer rounded-xl bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 bg-[length:200%_100%] motion-reduce:animate-none" />;
  if (hasFailed || !amount) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        <p>{t('admin:listingAmount.loadFailed', 'The listings could not be loaded.')}</p>
        <Button variant="outline" onClick={retry} className="bg-white">{t('admin:listingAmount.retry', 'Try again')}</Button>
      </div>
    );
  }

  const canChange = amount.of === 'agency' ? amount.agency.runs : amount.own.per !== 'online';
  const save = (event: React.FormEvent) => {
    event.preventDefault();
    const read = readListingChange(form);
    if (read.ok === false) { setProblem(read.problem); return; }
    change(read.value, { onSuccess: () => setForm(EMPTY_LISTING_CHANGE) });
  };
  const wrong = problem ? t(`admin:listingAmount.problem.${problem}`, PROBLEMS[problem]) : saveError?.message;

  return (
    <section aria-label={t('admin:listingAmount.title', 'Listings')} className="space-y-4 rounded-xl border border-gray-200 bg-white p-4">
      <h5 className="font-semibold text-gray-900">{t('admin:listingAmount.title', 'Listings')}</h5>
      <ListingsLeft side={amount.of === 'agency' ? { of: 'agency', amount: amount.agency } : { of: 'own', amount: amount.own }} />
      {canChange ? (
        <form onSubmit={save} noValidate className="space-y-3 border-t border-gray-100 pt-4">
          <ListingChangeFields form={form} problem={problem} disabled={isSaving} onChange={(changed) => { setForm((now) => ({ ...now, ...changed })); setProblem(null); reset(); }} />
          {wrong && <p role="alert" className="text-sm text-red-600">{wrong}</p>}
          {isSaved && !wrong && <p role="status" className="text-sm text-emerald-700">{t('admin:listingAmount.saved', 'Saved')}</p>}
          <Button type="submit" isLoading={isSaving}>{t('admin:listingAmount.save', 'Save change')}</Button>
        </form>
      ) : (
        <p className="text-sm text-gray-600">{of.kind === 'user' ? t('admin:listingAmount.freePlan', 'Without a paid plan the number is fixed. Give this account a plan first.') : t('admin:listingAmount.planEnded', "The agency's plan has ended. Renew it first.")}</p>
      )}
    </section>
  );
};

export default ListingAmountCard;
