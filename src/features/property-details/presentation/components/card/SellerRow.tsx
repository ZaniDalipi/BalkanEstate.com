import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Seller } from '@/src/shared/types';
import { optimizeImageUrl, retryWithOriginalImage } from '@/src/infrastructure/media/mediaConfig';
import { getSellerDisplayName, getSellerRoleLabel } from '@/shared/utils/seller';
import SellerAvatar from '@/shared/components/property/SellerAvatar';
import { SoftIcon } from '@/src/shared/illustrations';

interface SellerRowProps {
  seller: Seller;
  sellerId?: string;
}

/**
 * Who is selling: avatar, name (real name, then agency name, then role label) and role,
 * with the agent's agency on the right. The row wraps instead of squeezing, so in a
 * narrow grid the agency drops below rather than truncating the name to one letter.
 */
const SellerRow: React.FC<SellerRowProps> = ({ seller, sellerId }) => {
  const { t } = useTranslation('property');
  const [logoFailed, setLogoFailed] = useState(false);
  const labels = { agent: t('property:seller.agent', 'Agent'), private: t('property:seller.private', 'Private Seller') };
  const display = getSellerDisplayName(seller, labels);

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
      <div className="relative flex-shrink-0">
        <SellerAvatar seller={seller} seed={sellerId} size={32} className="border-2 border-white shadow-md" />
        <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-white"></span>
      </div>

      <div className="min-w-[5rem] flex-1">
        {/* No name line when the fallback is the role label: the badge already says it. */}
        {!display.isFallback && (
          <p className="text-xs font-semibold text-neutral-800 truncate" title={display.name}>{display.name}</p>
        )}
        <span className={`inline-flex items-center text-[10px] font-medium px-1.5 py-[1px] rounded-full ${seller.type === 'agent' ? 'bg-blue-50 text-blue-600' : 'bg-neutral-50 text-neutral-500'}`}>
          {getSellerRoleLabel(seller, labels)}
        </span>
      </div>

      {seller.type === 'agent' && seller.agencyName && (
        <div className="ml-auto flex items-center gap-1.5 min-w-0 max-w-[9.5rem] bg-neutral-50 pl-1.5 pr-2 py-1 rounded-lg border border-neutral-200" title={seller.agencyName}>
          {seller.agencyLogo && !logoFailed ? (
            <img
              src={optimizeImageUrl(seller.agencyLogo, { width: 48 }) || seller.agencyLogo}
              alt={`${seller.agencyName} - Real Estate Agency`}
              loading="lazy"
              decoding="async"
              width={20}
              height={20}
              className="w-5 h-5 rounded object-contain bg-white flex-shrink-0 overflow-hidden"
              // Preset failed → try the original; still failing → the icon, never broken alt text.
              onError={(e) => { if (!retryWithOriginalImage(e.currentTarget)) setLogoFailed(true); }}
            />
          ) : (
            <SoftIcon name="building" className="w-5 h-5 flex-shrink-0" />
          )}
          <p className="min-w-0 text-[10px] font-medium text-neutral-700 truncate">
            <span className="sr-only">{t('property:seller.agency')}: </span>
            {seller.agencyName}
          </p>
        </div>
      )}
    </div>
  );
};

export default SellerRow;
