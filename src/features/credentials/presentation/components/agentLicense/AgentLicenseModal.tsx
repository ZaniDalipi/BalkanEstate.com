import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { AlertCircle } from 'lucide-react';
import { useEscapeLayer } from '@/src/shared/hooks/useEscapeLayer';
import type { AgentLicenseData } from '../../../domain/agentLicenseForm';
import { useAgentLicenseForm } from '../../hooks/useAgentLicenseForm';
import LicenseModalHeader from './LicenseModalHeader';
import LicenseModalFooter from './LicenseModalFooter';
import PhoneField from './PhoneField';
import NoLicenseToggle from './NoLicenseToggle';
import LicenseIdFields from './LicenseIdFields';
import LanguagePicker from './LanguagePicker';
import AgencyJoinFields from './AgencyJoinFields';

export interface AgentLicenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (licenseData: AgentLicenseData) => Promise<void>;
  currentLicenseNumber?: string;
  currentAgentId?: string;
  currentPhone?: string;
  /** When true, only show the phone number field (for private seller role switch) */
  phoneOnly?: boolean;
  /** Whether the user has an active Pro subscription (required to join an agency) */
  hasProSubscription?: boolean;
  /** Callback when user wants to navigate to pricing page */
  onNavigateToPricing?: () => void;
}

const TITLE_ID = 'agent-license-modal-title';

/** Becoming an agent, joining an agency, or (for a seller) adding a phone number. */
const AgentLicenseModal: React.FC<AgentLicenseModalProps> = ({ phoneOnly = false, hasProSubscription = false, onNavigateToPricing, ...props }) => {
  const { t } = useTranslation(['modals']);
  const form = useAgentLicenseForm({ ...props, phoneOnly, hasProSubscription });
  const panelRef = useRef<HTMLDivElement>(null);
  useEscapeLayer(panelRef, form.close, props.isOpen);

  useEffect(() => {
    if (!props.isOpen) return;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [props.isOpen]);

  if (!props.isOpen) return null;

  const onSubmit = (e: React.FormEvent) => { e.preventDefault(); e.stopPropagation(); void form.submit(); };

  return createPortal(
    <div className="fixed inset-0 z-[5000] flex items-start sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-6" onClick={form.close}>
      <div
        ref={panelRef}
        className="bg-white w-full flex flex-col rounded-b-[2rem] sm:rounded-2xl max-h-[96dvh] sm:max-h-[85vh] sm:max-w-lg shadow-2xl"
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={TITLE_ID}
      >
        <LicenseModalHeader titleId={TITLE_ID} phoneOnly={phoneOnly} joining={form.joining} isSubmitting={form.isSubmitting} onClose={form.close} />
        <form onSubmit={onSubmit} className="flex-1 overflow-y-auto overscroll-contain">
          <div className="px-6 py-5 space-y-5">
            {form.error && (
              <div role="alert" className="flex items-start gap-2 px-3.5 py-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600 font-medium">
                <AlertCircle className="w-3.5 h-3.5 mt-px flex-shrink-0 text-red-400" />
                {form.error}
              </div>
            )}
            {phoneOnly ? (
              <PhoneField form={form} autoFocus hint={t('modals:agentLicense.phoneOnlyHint', 'Your phone number will be shown on your listings so buyers can reach you.')} />
            ) : (
              <>
                {!form.joining && <NoLicenseToggle form={form} />}
                <LicenseIdFields form={form} />
                <PhoneField form={form} hint={t('modals:agentLicense.phoneHint', 'Required for agents and sellers. Clients will use this to contact you.')} />
                {!form.joining && <LanguagePicker form={form} />}
                <div className="border-t border-gray-100" />
                <AgencyJoinFields form={form} hasProSubscription={hasProSubscription} onNavigateToPricing={onNavigateToPricing} />
              </>
            )}
          </div>
        </form>
        <LicenseModalFooter
          phoneOnly={phoneOnly}
          joining={form.joining}
          noLicense={form.input.noLicense}
          isSubmitting={form.isSubmitting}
          onCancel={form.close}
          onSubmit={() => void form.submit()}
        />
      </div>
    </div>,
    document.body
  );
};

export default AgentLicenseModal;
