import React from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
    show: boolean;
    isForRent: boolean;
    onOpen: (e: React.MouseEvent) => void;
    stopKeys: (e: React.KeyboardEvent) => void;
}

/** Booking (rent) or enquiry (sale) button that emerges on hover. */
const CardBookingCta: React.FC<Props> = (props) => {
    const { show, isForRent, onOpen, stopKeys } = props;
    const { t } = useTranslation(['villas']);
    return (
        <>
        {/* ── CTA — emerges on hover; booking (rent) or enquiry (sale) ── */}
        {show && (
            <div className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none">
                <button
                    type="button"
                    onClick={onOpen}
                    onKeyDown={stopKeys}
                    className="villa-cta-btn pointer-events-auto px-6 py-2.5 rounded-full text-sm font-bold text-white border border-white/35 backdrop-blur-sm shadow-2xl hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
                    aria-label={isForRent ? t('villas:booking.requestToBook', 'Request to Book') : t('villas:booking.enquire', 'Request Details')}
                >
                    {isForRent ? t('villas:booking.requestToBook', 'Request to Book') : t('villas:booking.enquire', 'Request Details')} &rarr;
                </button>
            </div>
        )}
        </>
    );
};

export default CardBookingCta;
