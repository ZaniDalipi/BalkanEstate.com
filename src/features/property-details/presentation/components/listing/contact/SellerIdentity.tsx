import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import SellerAvatar from '@/shared/components/property/SellerAvatar';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';

/** The seller: an agent links to their profile; a private seller is shown as such. */
export const SellerIdentity: React.FC<{ property: Property }> = ({ property }) => {
  const { t } = useTranslation(['property', 'rental', 'common']);
  return (
    <>
      {property.seller?.type === 'agent' ? (
        <button
          onClick={() => {
            const agentIdentifier = property.seller?.agentId || property.sellerId;
            navigate(paths.agent(agentIdentifier));
          }}
          className="flex items-center gap-4 mb-4 w-full p-2 -m-2 rounded-xl hover:bg-blue-50 transition-colors group cursor-pointer text-left"
        >
          <SellerAvatar
            seller={property.seller}
            seed={property.sellerId}
            size={48}
            className="ring-2 ring-neutral-100 group-hover:ring-blue-200 transition-all flex-shrink-0"
          />
          <div className="flex-1">
            <p className="font-bold text-base text-neutral-900 group-hover:text-blue-600 transition-colors">{property.seller?.name}</p>
            <div className="flex items-center gap-2">
              <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-blue-100 text-blue-700">
                {t('property:seller.agent')}
              </span>
              <span className="text-xs text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity">
                {t('property:seller.viewProfile', 'View Profile')} →
              </span>
            </div>
          </div>
        </button>
      ) : (
        <div className="flex items-center gap-4 mb-4">
          <SellerAvatar
            seller={property.seller}
            seed={property.sellerId}
            size={48}
            className="ring-2 ring-neutral-100 flex-shrink-0"
          />
          <div className="flex-1">
            <p className="font-bold text-base text-neutral-900">{property.seller?.name}</p>
            <div className="flex items-center gap-2">
              <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-green-100 text-green-700">
                {t('property:seller.private')}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
