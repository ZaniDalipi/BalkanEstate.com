import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/* ── Trust strip below hero ── */
const TrustStrip: React.FC = () => {
    const { t } = useTranslation(['villas']);
    const items = [
        { icon: 'landmark' as const, title: t('villas:trust.handpicked', 'Handpicked Estates'), desc: t('villas:trust.handpickedDesc', 'Every villa personally vetted for exceptional quality') },
        { icon: 'concierge' as const, title: t('villas:trust.concierge', 'Dedicated Concierge'),  desc: t('villas:trust.conciergeDesc', 'White-glove support from inquiry to checkout')  },
        { icon: 'diamond' as const, title: t('villas:trust.bestPrice', 'Best-Price Promise'),  desc: t('villas:trust.bestPriceDesc', 'No hidden fees — ever. Book with total confidence')  },
        { icon: 'lock' as const, title: t('villas:trust.privacy', 'Complete Privacy'),    desc: t('villas:trust.privacyDesc', 'Your stay, your retreat — absolute discretion guaranteed')    },
    ];
    return (
        // Wraps into a 2x2 grid on a phone rather than scrolling sideways.
        // As a 170px-wide horizontal strip it showed two and a bit items on a
        // 390px screen, with the third sliced down the middle and no visible
        // affordance saying it could be scrolled — it read as broken layout
        // rather than as more content.
        <div className="border-b border-black/[0.06] bg-white">
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-black/[0.05]">
                {items.map((item, i) => (
                    <div key={i} className="flex items-start gap-2.5 px-3 py-3 sm:px-4">
                        <SoftIcon name={item.icon} className="w-7 h-7 flex-shrink-0" />
                        <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-neutral-700 leading-tight">{item.title}</p>
                            <p className="text-[10px] text-neutral-400 leading-snug mt-0.5">{item.desc}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default TrustStrip;
