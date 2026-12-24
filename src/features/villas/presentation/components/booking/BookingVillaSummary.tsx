import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { formatPrice } from '@/src/shared/utils/currency';
import { SoftIcon } from '@/src/shared/illustrations';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';

interface Props { property: Property; isForRent: boolean }

/** Villa preview with its price, then the quiet "the host calls you" note. */
const BookingVillaSummary: React.FC<Props> = ({ property, isForRent }) => {
  const { t } = useTranslation(['villas']);
  return (
    <>
      <div className="flex gap-3.5 mb-5 items-center">
        {property.imageUrl && (
          <img
            src={optimizeImageUrl(property.imageUrl, { width: 160, quality: 'auto', crop: 'fill' })}
            alt={property.title}
            loading="lazy"
            decoding="async"
            className="w-[68px] h-[68px] rounded-2xl object-cover flex-shrink-0"
            style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.12)' }}
          />
        )}
        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-semibold text-neutral-900 tracking-[-0.01em] truncate">{property.title}</p>
          <p className="text-[13px] text-neutral-400 truncate">{property.city}{property.country ? `, ${property.country}` : ''}</p>
          {!property.isNegotiable && property.price > 0 ? (
            <p className="text-[15px] font-semibold mt-0.5 text-neutral-900">
              {formatPrice(property.price, property.country)}
              {isForRent && <span className="text-[13px] font-normal text-neutral-400"> {t('villas:booking.perNight', '/ night')}</span>}
            </p>
          ) : (
            <p className="text-[14px] font-semibold mt-0.5 text-neutral-900">{t('villas:booking.byNegotiation', 'By negotiation')}</p>
          )}
        </div>
      </div>

      <div className="flex items-start gap-2.5 mb-5 rounded-2xl p-3.5" style={{ background: 'rgba(120,120,128,0.06)' }}>
        <SoftIcon name="phone" className="w-5 h-5 flex-shrink-0" />
        <p className="text-[12.5px] leading-relaxed text-neutral-500">
          {isForRent
            ? t('villas:booking.callYouNote', 'No online payment. Send your request and the villa host calls you directly to confirm dates, price and arrange your stay.')
            : t('villas:booking.enquireNote', 'No online payment. Send your enquiry and the villa owner calls you directly with the details and to arrange a viewing.')}
        </p>
      </div>
    </>
  );
};

export default BookingVillaSummary;
