import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { formatPrice } from '@/src/shared/utils/currency';
import { SoftIcon } from '@/src/shared/illustrations';
import { CANCEL_LABEL } from '../../../domain/villaCard';

/** Title, place, beds/baths/area, the price tag, and the check-in/cleaning/policy strip. */
const CardDetails: React.FC<{ property: Property; isForRent: boolean }> = (props) => {
    const { property, isForRent } = props;
    const { t } = useTranslation(['villas', 'property']);
    return (
        <>
        {/* ── Bottom content overlay ── */}
        <div className="absolute bottom-0 left-0 right-0 px-4 pb-4 pt-8 z-20">
            <div className="flex items-end justify-between gap-3">
                {/* Left: title + location + stats */}
                <div className="min-w-0 flex-1">
                    <h3 className="text-white font-bold text-sm sm:text-[15px] leading-snug mb-0.5 drop-shadow-md line-clamp-1">
                        {property.title || (property.beds > 0
                            ? t('villas:card.bedTitle', '{{beds}}-Bed Luxury Villa', { beds: property.beds })
                            : t('villas:card.defaultTitle', 'Luxury Villa'))}
                    </h3>
                    <p className="flex items-center gap-1 text-white/60 text-[11px] mb-2">
                        <SoftIcon name="pin" className="w-4 h-4 flex-shrink-0" />
                        {property.city}{property.country ? `, ${property.country}` : ''}
                    </p>
                    {/* Stat dots */}
                    <div className="flex items-center gap-3 text-white/50 text-[11px]">
                        {property.beds  > 0 && (
                            <span className="flex items-center gap-1">
                                <SoftIcon name="bed" className="w-4 h-4" />
                                <span>{property.beds}</span>
                            </span>
                        )}
                        {property.baths > 0 && (
                            <span className="flex items-center gap-1">
                                <SoftIcon name="bath" className="w-4 h-4" />
                                <span>{property.baths}</span>
                            </span>
                        )}
                        {property.sqft  > 0 && (
                            <span className="flex items-center gap-1">
                                <SoftIcon name="area" className="w-4 h-4" />
                                <span>{property.sqft} m²</span>
                            </span>
                        )}
                    </div>
                </div>

                {/* Right: price tag */}
                <div className="flex-shrink-0 text-right">
                    {property.isNegotiable ? (
                        <span className="text-xs font-bold px-2.5 py-1.5 rounded-xl"
                            style={{ color: 'var(--color-villa-gold-bright)', background: 'rgba(255,165,0,0.15)', border: '1px solid rgba(255,165,0,0.25)' }}
                        >
                            {t('property:byNegotiation', 'By Negotiation')}
                        </span>
                    ) : (
                        <div className="villa-price-tag inline-block px-3 py-1.5 rounded-xl">
                            <div className="text-white font-extrabold text-lg leading-none tracking-tight"
                                 style={{ textShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>
                                {formatPrice(property.price, property.country)}
                            </div>
                            {isForRent && (
                                <div className="text-[10px] font-bold text-center mt-0.5" style={{ color: 'var(--color-villa-gold-bright)' }}>
                                    {t('villas:booking.perNight', '/ night')}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Micro-strip: check-in / cleaning / policy */}
            {(property.checkInTime || (property.cleaningFee ?? 0) > 0 || property.cancellationPolicy) && (
                <div className="mt-1.5 flex items-center flex-wrap gap-x-2 text-white/35 text-[10px]">
                    {property.checkInTime && (
                        <span><SoftIcon name="clock" className="inline-block w-3.5 h-3.5 mr-0.5 align-[-3px]" />{property.checkInTime}{property.checkOutTime ? `–${property.checkOutTime}` : ''}</span>
                    )}
                    {(property.cleaningFee ?? 0) > 0 && (
                        <span>· {t('villas:card.cleaningFee', '+{{price}} cleaning', {
                            price: formatPrice(property.cleaningFee as number, property.country),
                        })}</span>
                    )}
                    {property.cancellationPolicy && (
                        <span>· {CANCEL_LABEL[property.cancellationPolicy]
                            ? t(CANCEL_LABEL[property.cancellationPolicy].key, CANCEL_LABEL[property.cancellationPolicy].fallback)
                            : property.cancellationPolicy}</span>
                    )}
                </div>
            )}
        </div>
        </>
    );
};

export default CardDetails;
