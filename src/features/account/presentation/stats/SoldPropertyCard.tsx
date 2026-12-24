import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { BathIcon, BedIcon, BuildingOfficeIcon, CalendarIcon, MapPinIcon, SqftIcon } from '@/src/shared/icons';
import { formatPrice } from '@/src/shared/utils/currency';
import type { SaleRecord } from '../../domain/profileStats';

const Fact: React.FC<{ icon: React.ReactNode; value: number }> = ({ icon, value }) => (
  <div className="flex flex-col items-center bg-neutral-100 py-1.5 rounded text-xs">
    {icon}
    <span className="font-bold text-neutral-800">{value}</span>
  </div>
);
const FACT_ICON = 'w-3 h-3 text-primary mb-0.5';

/** A sold property: photo with the sold badge, type and price, then where, size, and when it sold. */
const SoldPropertyCard: React.FC<{ sale: SaleRecord }> = ({ sale }) => {
  const { t } = useTranslation(['account']);
  const [imageError, setImageError] = useState(false);

  return (
    <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      <div className="relative h-36 bg-neutral-100">
        {sale.imageUrl && !imageError ? (
          <img
            src={optimizeImageUrl(sale.imageUrl, { width: 480 }) || sale.imageUrl}
            alt={sale.propertyTitle || sale.propertyAddress}
            className="w-full h-full object-cover grayscale-[30%]"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-neutral-200 to-neutral-300">
            <BuildingOfficeIcon className="w-10 h-10 text-neutral-400" />
          </div>
        )}
        <div className="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-bold px-2 py-1 rounded-md shadow flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-white rounded-full" />
          {t('account:statistics.sold')}
        </div>
        <div className="absolute bottom-2 left-2 bg-white/90 backdrop-blur-sm text-neutral-800 text-[10px] font-semibold px-2 py-1 rounded-md capitalize">{sale.propertyType}</div>
        <div className="absolute bottom-2 right-2 bg-green-600 text-white text-xs font-bold px-2 py-1 rounded-md shadow">{formatPrice(sale.salePrice, sale.propertyCountry)}</div>
      </div>

      <div className="p-3">
        {sale.propertyTitle && <h4 className="text-sm font-bold text-neutral-900 mb-1 line-clamp-1">{sale.propertyTitle}</h4>}
        <p className="text-xs text-neutral-600 mb-2 line-clamp-1">{sale.propertyAddress}</p>
        <div className="flex items-center gap-1 text-xs text-neutral-500 mb-2">
          <MapPinIcon className="w-3 h-3" />
          <span>{sale.propertyCity}, {sale.propertyCountry}</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 mb-3">
          {!!sale.beds && <Fact icon={<BedIcon className={FACT_ICON} />} value={sale.beds} />}
          {!!sale.baths && <Fact icon={<BathIcon className={FACT_ICON} />} value={sale.baths} />}
          {!!sale.sqft && <Fact icon={<SqftIcon className={FACT_ICON} />} value={sale.sqft} />}
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-neutral-100 text-[10px] text-neutral-500">
          <div className="flex items-center gap-1">
            <CalendarIcon className="w-3 h-3" />
            <span>{new Date(sale.soldAt).toLocaleDateString()}</span>
          </div>
          <span className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-medium">{t('account:statistics.daysOnMarket', { count: sale.daysOnMarket })}</span>
        </div>
      </div>
    </div>
  );
};

export default SoldPropertyCard;
