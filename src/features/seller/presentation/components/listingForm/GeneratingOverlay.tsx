/** Full-screen notice shown while the AI reads the photos. */
import React from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { LISTING_NS } from './listingFormState';
import { SoftIcon } from '@/src/shared/illustrations';

const GeneratingOverlay: React.FC<{ open: boolean }> = ({ open }) => {
    const { t } = useTranslation(LISTING_NS);
    if (!open) return null;
    return createPortal(
        <div className="fixed inset-0 z-[5000] flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}>
            <div className="bg-white/90 backdrop-blur-xl rounded-3xl p-8 sm:p-10 landscape:p-6 shadow-2xl border border-white/50 max-w-sm w-full mx-4 text-center dialog-fit">
                {/* Animated spinner */}
                <div className="relative w-20 h-20 mx-auto mb-6">
                    <div className="absolute inset-0 rounded-full border-4 border-gray-200" />
                    <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-purple-500 border-r-blue-400 animate-spin" />
                    <div className="absolute inset-2 flex items-center justify-center">
                        <SoftIcon name="sparkles" className="w-10 h-10" />
                    </div>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">
                    {t('seller:createListing.progress.analyzing', 'Analyzing your images...')}
                </h3>
                <p className="text-sm text-gray-500 mb-5">
                    {t('seller:createListing.progress.analyzingHint', 'Our AI is identifying rooms, features, and details from your photos. This may take a moment.')}
                </p>
                <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                    <div className="bg-gradient-to-r from-purple-500 via-blue-400 to-cyan-400 h-2.5 rounded-full animate-pulse w-2/3" />
                </div>
            </div>
        </div>,
        document.body,
    );
};

export default GeneratingOverlay;
