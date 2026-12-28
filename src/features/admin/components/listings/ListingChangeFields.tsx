import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import type { ListingChangeForm, ListingChangeProblem } from '../../utils/listingChange';

const INPUT = 'min-h-[44px] w-full rounded-lg border border-gray-300 px-3 text-base focus:border-transparent focus:ring-2 focus:ring-blue-500 sm:text-sm';

interface ListingChangeFieldsProps { form: ListingChangeForm; problem: ListingChangeProblem | null; disabled: boolean; onChange: (change: Partial<ListingChangeForm>) => void }

/** How many to add, how many are used, why, and whether the person is told. */
const ListingChangeFields: React.FC<ListingChangeFieldsProps> = ({ form, problem, disabled, onChange }) => {
  const { t } = useTranslation(['admin']);
  const id = useId();
  const number = (field: 'add' | 'used', label: string, hint: string) => (
    <div>
      <label htmlFor={`${id}-${field}`} className="mb-1 block text-xs font-semibold text-gray-700">{label}</label>
      <input id={`${id}-${field}`} type="number" inputMode="numeric" step={1} value={form[field]} disabled={disabled} aria-invalid={problem === field} aria-describedby={`${id}-${field}-hint`}
        onChange={(event) => onChange({ [field]: event.target.value })} className={INPUT} />
      <p id={`${id}-${field}-hint`} className="mt-1 text-xs text-gray-500">{hint}</p>
    </div>
  );
  return (
    <fieldset className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {number('add', t('admin:listingAmount.add', 'Listings to add'), t('admin:listingAmount.addHint', 'Only for the month or year that runs now. A minus takes added ones back.'))}
        {number('used', t('admin:listingAmount.used', 'Correct how many are used'), t('admin:listingAmount.usedHint', 'Leave it empty to keep the number.'))}
      </div>
      <div>
        <label htmlFor={`${id}-reason`} className="mb-1 block text-xs font-semibold text-gray-700">{t('admin:listingAmount.reason', 'Reason (optional)')}</label>
        <input id={`${id}-reason`} type="text" maxLength={500} value={form.reason} disabled={disabled} onChange={(event) => onChange({ reason: event.target.value })} className={INPUT} />
      </div>
      <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" checked={form.tell} disabled={disabled} onChange={(event) => onChange({ tell: event.target.checked })} className="h-4 w-4 rounded border-gray-300" />
        {t('admin:listingAmount.tell', 'Tell them when listings are added')}
      </label>
    </fieldset>
  );
};

export default ListingChangeFields;
