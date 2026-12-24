import React from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { XMarkIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import type { Agency } from '@/src/shared/types/models';
import AgencyContactSection from './AgencyContactSection';
import AgencySubscriptionSection from './AgencySubscriptionSection';
import AgencyProfileExtras from './AgencyProfileExtras';
import AgencyAgentsSection from './AgencyAgentsSection';

export interface AgencyViewModalProps {
  viewingAgency: Agency;
  setIsViewModalOpen: (open: boolean) => void;
  handleActivateSubscription: (agencyId: string, agencyName: string) => void;
  handleDeactivateSubscription: (agencyId: string, agencyName: string) => void;
  subscriptionLoading: string | null;
  formatDate: (dateString: string) => string;
}

/** The admin's read-only window for one agency. */
const AgencyViewModal: React.FC<AgencyViewModalProps> = ({
  viewingAgency, setIsViewModalOpen, handleActivateSubscription, handleDeactivateSubscription, subscriptionLoading, formatDate,
}) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
          <h3 className="text-xl font-bold">{t('admin:agencyManager.agencyDetails')}</h3>
          <button onClick={() => setIsViewModalOpen(false)}>
            <XMarkIcon className="w-6 h-6 text-gray-500 hover:text-gray-700" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Logo and Basic Info */}
          <div className="flex items-start gap-4">
            {viewingAgency.logo ? (
              <img
                src={optimizeImageUrl(viewingAgency.logo, { width: 240 }) || viewingAgency.logo}
                alt={viewingAgency.name}
                loading="lazy"
                decoding="async"
                className="w-24 h-24 rounded-lg object-cover"
              />
            ) : (
              <SoftIcon name="building" className="w-24 h-24 flex-shrink-0" />
            )}
            <div className="flex-1">
              <h4 className="text-2xl font-bold text-gray-900">{viewingAgency.name}</h4>
              <p className="text-sm text-gray-500 mt-1">{viewingAgency.slug}</p>
              {viewingAgency.description && (
                <p className="text-gray-700 mt-2">{viewingAgency.description}</p>
              )}
            </div>
          </div>
          <AgencyContactSection viewingAgency={viewingAgency} />

          {/* Owner Info */}
          {viewingAgency.ownerId && typeof viewingAgency.ownerId === 'object' && (
            <div className="border-t pt-4">
              <h5 className="font-semibold text-gray-900 mb-3">{t('admin:agencyManager.owner')}</h5>
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="font-medium text-gray-900">{viewingAgency.ownerId.name}</div>
                <div className="text-sm text-gray-600">{viewingAgency.ownerId.email}</div>
                {viewingAgency.ownerId.role && (
                  <div className="text-xs text-gray-500 mt-1">{t('admin:agencyManager.role')}: {viewingAgency.ownerId.role}</div>
                )}
              </div>
            </div>
          )}
          <AgencySubscriptionSection
            viewingAgency={viewingAgency}
            handleActivateSubscription={handleActivateSubscription}
            handleDeactivateSubscription={handleDeactivateSubscription}
            subscriptionLoading={subscriptionLoading}
            formatDate={formatDate}
          />
          <AgencyProfileExtras viewingAgency={viewingAgency} />
          <AgencyAgentsSection viewingAgency={viewingAgency} formatDate={formatDate} />
        </div>
      </div>
    </div>
  );
};

export default AgencyViewModal;
