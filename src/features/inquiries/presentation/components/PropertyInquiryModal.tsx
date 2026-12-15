import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import DraftRestoredNotice from '@/src/shared/components/ui/DraftRestoredNotice';
import FormLeaveGuard from '@/src/shared/components/forms/FormLeaveGuard';
import { Property } from '@/types';
import { XMarkIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import { inquiryBody, withListingReference } from '../../domain/inquiry';
import { sendPropertyInquiry } from '../../data/inquiryApi';
import { useInquiryForm } from '../hooks/useInquiryForm';
import PropertyInquiryPreview from './PropertyInquiryPreview';
import PropertyInquiryForm from './PropertyInquiryForm';

interface PropertyInquiryModalProps {
  property: Property;
  isOpen: boolean;
  onClose: () => void;
  defaultName?: string;
  defaultEmail?: string;
  defaultPhone?: string;
}

const PropertyInquiryModal: React.FC<PropertyInquiryModalProps> = ({
  property,
  isOpen,
  onClose,
  defaultName = '',
  defaultEmail = '',
  defaultPhone = '',
}) => {
  const { t } = useTranslation(['property', 'common']);
  const form = useInquiryForm({
    draftId: `property-inquiry-${property.id}`,
    ns: 'property',
    defaults: { name: defaultName, email: defaultEmail, phone: defaultPhone },
    send: (v) => sendPropertyInquiry({
      propertyId: property.id,
      ...inquiryBody(v, withListingReference(v.message.trim(), property)),
    }),
  });
  const [mounted, setMounted] = useState(false);

  // Ensure we only render portal on client side
  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  if (!isOpen || !mounted) return null;

  const modalContent = (
    <>
      <style>{`
        @keyframes inquiry-modal-fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes inquiry-modal-pop {
          from { opacity: 0; transform: scale(0.95) translateY(10px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .inquiry-modal-backdrop {
          animation: inquiry-modal-fade-in 0.2s ease-out;
        }
        .inquiry-modal-content {
          animation: inquiry-modal-pop 0.3s ease-out;
        }
      `}</style>
      <div
        className="inquiry-modal-backdrop fixed inset-0 z-[99999] flex items-end sm:items-center justify-center p-0 sm:p-4"
        style={{
          backgroundColor: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(4px)',
        }}
        onClick={onClose}
      >
        <div
          className="inquiry-modal-content bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl shadow-2xl max-h-[90vh] overflow-y-auto"
          onClick={e => e.stopPropagation()}
        >
        {/* Header */}
        <div className="bg-gradient-to-r from-primary to-primary-dark p-4 flex items-center justify-between sticky top-0 z-10">
          <div>
            <h2 className="text-lg font-bold text-white">
              {t('property:inquiry.title', 'Send Inquiry')}
            </h2>
            <p className="text-sm text-white/80 line-clamp-1">
              {property.title}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-1 flex-shrink-0"
            aria-label={t('common:ui.propertyInquiryModal.close', 'Close')}
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="p-4 sm:p-6">
          {form.success ? (
            <div className="text-center py-8">
              <SoftIcon name="check" className="mx-auto h-16 w-16 mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {t('property:inquiry.successTitle', 'Inquiry Sent!')}
              </h3>
              <p className="text-gray-600 mb-6">
                {t('property:inquiry.successMessage', 'Your message has been sent to the property owner. They will contact you soon.')}
              </p>
              <button
                onClick={onClose}
                className="px-6 py-2 bg-primary text-white rounded-lg font-semibold hover:bg-primary-dark transition-colors"
              >
                {t('common:close', 'Close')}
              </button>
            </div>
          ) : (
            <>
              <PropertyInquiryPreview property={property} />

              {form.error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-700 text-sm">{form.error}</p>
                </div>
              )}

              <FormLeaveGuard dirty={isOpen && form.isDirty} bypassRef={form.draft.stoppedRef} onDiscard={form.draft.finish} />

              <DraftRestoredNotice savedAt={form.draft.restoredAt} onDiscard={form.discardDraft} className="mb-4" />

              <PropertyInquiryForm form={form} />

              <p className="mt-4 text-xs text-neutral-500 text-center">
                {t('property:inquiry.privacyNote', 'By submitting, you agree to be contacted by the property owner regarding this listing.')}
              </p>
            </>
          )}
        </div>
        </div>
      </div>
    </>
  );

  // Use portal to render at document body level, bypassing any parent CSS constraints
  return createPortal(modalContent, document.body);
};

export default PropertyInquiryModal;
