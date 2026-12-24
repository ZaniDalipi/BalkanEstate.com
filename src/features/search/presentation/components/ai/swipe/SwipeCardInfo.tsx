import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { formatPrice } from '@/src/shared/utils/currency';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';

const GLASS_PANEL: React.CSSProperties = {
  background: 'linear-gradient(135deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.05) 100%)',
  backdropFilter: 'blur(20px) saturate(1.8)',
  WebkitBackdropFilter: 'blur(20px) saturate(1.8)',
  border: '1px solid rgba(255,255,255,0.18)',
  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.2), 0 8px 32px rgba(0,0,0,0.2)',
};
const STAT: React.CSSProperties = { background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.08)' };

const Stat: React.FC<{ icon: SoftIconName; children: React.ReactNode }> = ({ icon, children }) => (
  <span className="flex items-center gap-1 text-xs font-semibold text-white/80 px-2.5 py-1 rounded-lg" style={STAT}>
    <SoftIcon name={icon} className="w-4 h-4" /> {children}
  </span>
);

/** The frosted panel at the bottom of a swipe card: price, type, title, place, rooms and area. */
const SwipeCardInfo: React.FC<{ property: Property }> = ({ property }) => {
  const { t } = useTranslation(['property']);
  return (
    <div className="absolute bottom-0 left-0 right-0 z-10 p-4">
      <div className="rounded-2xl p-4 overflow-hidden relative" style={GLASS_PANEL}>
        <div className="absolute inset-0 rounded-2xl pointer-events-none" style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, transparent 50%)' }} />
        <div className="relative">
          <div className="flex items-start justify-between gap-3 mb-2">
              <span className="text-white font-bold text-xl tracking-tight drop-shadow-sm">
                  {property.isNegotiable ? t('property:byNegotiation', 'By Negotiation') : formatPrice(property.price, property.country)}
            </span>
            {property.propertyType && (
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/60 px-2.5 py-1 rounded-full" style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.12)' }}>
                {property.propertyType}
              </span>
            )}
          </div>
          {property.title && <p className="text-white/90 font-semibold text-sm line-clamp-1 mb-1.5">{property.title}</p>}
          <div className="flex items-center gap-1.5 text-white/60 mb-3">
            <SoftIcon name="pin" className="w-4 h-4 flex-shrink-0" />
            <span className="text-xs font-medium">{property.city}, {property.country}</span>
          </div>
          <div className="flex items-center gap-2">
            {property.beds > 0 && <Stat icon="bed">{property.beds}</Stat>}
            {property.baths > 0 && <Stat icon="bath">{property.baths}</Stat>}
            {property.sqft > 0 && <Stat icon="area">{property.sqft}m²</Stat>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SwipeCardInfo;
