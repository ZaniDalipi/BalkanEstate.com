import React, { useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import PaymentWindow from '@/src/features/payments/PaymentWindow.lazy';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useDialogs } from '@/src/app/store/dialogsStore';
import { useEscapeLayer } from '@/src/shared/hooks/useEscapeLayer';
import ConfirmationModal from '@/src/shared/components/ui/ConfirmationModal';
import { SoftIcon } from '@/src/shared/illustrations';
import { useAgencyCreationDialog, type AgencyCreationDialog } from '../../hooks/creation/useAgencyCreationDialog';
import DialogHeader from './DialogHeader';
import DialogProgress from './DialogProgress';
import DialogNotices from './DialogNotices';
import DialogFooter from './DialogFooter';
import DialogInfoStep from './DialogInfoStep';
import DialogLocationStep from './DialogLocationStep';
import DialogContactStep from './DialogContactStep';
import DialogProfessionalStep from './DialogProfessionalStep';
import DialogOnlineStep from './DialogOnlineStep';

interface AgencyCreationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAgencyCreated: (agencyId: string) => void;
}

const STEP_BODIES: Record<number, React.FC<{ dialog: AgencyCreationDialog }>> = {
  1: DialogInfoStep, 2: DialogLocationStep, 3: DialogContactStep, 4: DialogProfessionalStep, 5: DialogOnlineStep,
};

/** Create an agency in 5 steps; with Enterprise at once, otherwise after paying. */
const AgencyCreationModal: React.FC<AgencyCreationModalProps> = ({ isOpen, onClose, onAgencyCreated }) => {
  const { t } = useTranslation(['agents', 'common']);
  const { state } = useAppContext();
  const hasPending = useDialogs((d) => d.pendingAgencyData !== null);
  const dialog = useAgencyCreationDialog(isOpen, onClose, onAgencyCreated);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  // Esc asks the same as the close button (the discard question when something was typed).
  useEscapeLayer(panelRef, dialog.requestClose, isOpen && !dialog.showCloseConfirmation && !dialog.showPaymentWindow);

  if (!isOpen) return null;
  const StepBody = STEP_BODIES[dialog.step];

  return (
    <>
      <ConfirmationModal
        isOpen={dialog.showCloseConfirmation}
        onClose={() => dialog.setShowCloseConfirmation(false)}
        onConfirm={() => { dialog.setShowCloseConfirmation(false); onClose(); }}
        title={t('common:ui.agencyCreationModal.discardChanges', 'Discard Changes?')}
        message={t('common:ui.agencyCreationModal.youHaveUnsavedChangesAre', 'You have unsaved changes. Are you sure you want to close this form?')}
        confirmLabel={t('common:ui.agencyCreationModal.discard', 'Discard')}
        cancelLabel={t('common:ui.agencyCreationModal.keepEditing', 'Keep Editing')}
        type="danger"
        cancelPrimary
      />

      {/* Clicking outside asks before closing, like the close button */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-stretch sm:items-center justify-center sm:p-4"
        onClick={dialog.requestClose}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="bg-white flex flex-col w-full h-full sm:rounded-2xl sm:h-auto sm:max-w-xl sm:max-h-[94vh] md:max-w-2xl shadow-2xl overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          <DialogHeader
            editing={hasPending}
            step={dialog.step}
            isCreating={dialog.isCreating}
            titleId={titleId}
            onClose={dialog.requestClose}
          />
          <DialogProgress step={dialog.step} />
          <DialogNotices dialog={dialog} onClose={onClose} />

          <div className="flex-1 overflow-y-auto px-5 py-4">
            {dialog.globalError && (
              <div role="alert" className="mb-4 p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5">
                <SoftIcon name="warning" className="w-6 h-6 flex-shrink-0" />
                <p className="text-sm text-red-700 font-medium">{dialog.globalError}</p>
              </div>
            )}
            {StepBody && <StepBody dialog={dialog} />}
          </div>

          <DialogFooter dialog={dialog} />
        </div>
      </div>

      <PaymentWindow
        isOpen={dialog.showPaymentWindow}
        onClose={dialog.closePayment}
        planName={dialog.enterprisePlan.name}
        planPrice={dialog.enterprisePlan.price}
        planInterval={dialog.enterprisePlan.interval}
        userRole={state.currentUser?.role === 'agent' ? 'agent' : 'private_seller'}
        userEmail={state.currentUser?.email}
        userCountry={state.currentUser?.country || 'RS'}
        onSuccess={dialog.handlePaymentSuccess}
        onError={dialog.handlePaymentError}
        productId={dialog.enterprisePlan.productId}
      />
    </>
  );
};

export default AgencyCreationModal;
