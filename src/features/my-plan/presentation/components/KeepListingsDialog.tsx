import React from 'react';
import { useTranslation } from 'react-i18next';
import DialogFrame from '@/src/shared/components/ui/DialogFrame';
import DialogButtons from '@/src/shared/components/ui/DialogButtons';
import type { Hiding } from '../../domain/plan';
import { useKeepListings } from '../hooks/useKeepListings';
import KeepListingRow from './KeepListingRow';
import LoadFailed from './LoadFailed';
import Shimmer from './Shimmer';
import { useAskBeforeClosing } from '@/src/shared/hooks/useAskBeforeClosing';
import { useChangedSinceOpen } from '@/src/shared/hooks/useChangedSinceOpen';

/** The person picks which listings stay online; without a choice the newest ones do. */
const KeepListingsDialog: React.FC<{ hiding: Hiding; onClose: () => void }> = ({ hiding, onClose }) => {
  const { t } = useTranslation(['myPlan', 'common']);
  const { listings, chosen, isLoading, loadFailed, retry, toggle, isFull, save, isSaving, saveFailed } = useKeepListings(hiding, onClose);
  const { changed } = useChangedSinceOpen(chosen);
  const { requestClose, question } = useAskBeforeClosing(changed, onClose);
  const counted = t('myPlan:hiding.chosen', { defaultValue: '{{chosen}} of {{limit}} chosen', chosen: chosen.length, limit: hiding.limit });

  return (
    <DialogFrame title={t('myPlan:hiding.choose', 'Choose what stays online')} subtitle={counted} onClose={requestClose} busy={isSaving}
      footer={<DialogButtons onCancel={requestClose} onSave={save} saving={isSaving} saveLabel={t('common:save', 'Save')}
        problem={saveFailed ? t('myPlan:hiding.saveFailed', 'Your choice was not saved. Try again.') : undefined} />}>
      <p className="mb-3 text-sm text-neutral-600">{t('myPlan:hiding.hint', { defaultValue: 'You can choose {{limit}}. If you choose none, the newest ones stay online.', limit: hiding.limit })}</p>
      <p role="status" className="sr-only">{counted}</p>
      {isLoading && <div className="space-y-2" aria-busy="true">{Array.from({ length: 4 }, (_, index) => <Shimmer key={index} className="h-16 w-full" />)}</div>}
      {loadFailed && <LoadFailed onRetry={retry} />}
      {!isLoading && !loadFailed && (
        <ul className="space-y-2">
          {listings.map((listing) => (
            <KeepListingRow key={listing.id} listing={listing} isChosen={chosen.includes(listing.id)} isOff={isFull && !chosen.includes(listing.id)} onToggle={() => toggle(listing.id)} />
          ))}
        </ul>
      )}
      {question}
    </DialogFrame>
  );
};

export default KeepListingsDialog;
