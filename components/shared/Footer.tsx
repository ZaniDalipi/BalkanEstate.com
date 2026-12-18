import React from 'react';
import { useTranslation } from 'react-i18next';
import FooterCityscape from './FooterCityscape';
import FooterBrand from './footer/FooterBrand';
import FooterLinkSection from './footer/FooterLinkSection';
import FooterContact from './footer/FooterContact';
import FooterCountries from './footer/FooterCountries';
import FooterPartners from './footer/FooterPartners';
import FooterBottomBar from './footer/FooterBottomBar';
import { BUYER_LINKS, SELLER_LINKS } from './footer/footerData';

interface FooterProps {
    className?: string;
    /** Sits inside a panel (e.g. the search results list) instead of spanning the window. */
    contained?: boolean;
}

const FULL_WIDTH_STYLE: React.CSSProperties = {
    width: '100vw',
    position: 'relative',
    left: '50%',
    right: '50%',
    marginLeft: '-50vw',
    marginRight: '-50vw',
};

/**
 * Clear the fixed things pinned over the foot of the screen — the sticky ad
 * bar (--sticky-ad-height, 0px when there is no bar) and, on mobile, the
 * BottomNav. They reserve no space of their own, so without this the end of
 * the footer sits underneath them and cannot be scrolled into view.
 */
const BOTTOM_RESERVE_STYLE: React.CSSProperties = {
    paddingBottom: 'calc(var(--sticky-ad-height, 0px) + env(safe-area-inset-bottom, 0px))',
};

/**
 * Site footer. The footer is a size container (`@container`) and every
 * breakpoint inside it is a container query (`@xl:`, `@5xl:` …), not a
 * viewport one: it is laid out for the width it actually gets — the full
 * window, a narrow results panel beside the map, a phone, or a zoomed-in
 * browser — so columns and text size always fit the space.
 */
const Footer: React.FC<FooterProps> = ({ className = '', contained = false }) => {
    const { t } = useTranslation('footer');
    return (
        <footer
            className={`@container relative bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white mt-auto overflow-hidden ${contained ? 'w-full rounded-t-2xl' : ''} ${className}`}
            style={contained ? BOTTOM_RESERVE_STYLE : { ...FULL_WIDTH_STYLE, ...BOTTOM_RESERVE_STYLE }}
        >
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-purple-600/10" />
            <div className="absolute inset-0 opacity-[0.03]" style={{
                backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
                backgroundSize: '40px 40px',
            }} />

            <div className="relative z-10 max-w-7xl mx-auto px-4 @xl:px-6 @5xl:px-8 pt-8 @xl:pt-10 @5xl:pt-12" style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom, 1.5rem))' }}>
                {/* 1 column → 2 → 3 → 12-column row, by the footer's own width */}
                <div className="grid grid-cols-1 @lg:grid-cols-2 @3xl:grid-cols-3 @6xl:grid-cols-12 gap-x-6 gap-y-7 @xl:gap-x-8 @xl:gap-y-8 @7xl:gap-x-10">
                    <div className="@lg:col-span-2 @3xl:col-span-3 @6xl:col-span-3">
                        <FooterBrand />
                    </div>
                    <div className="@lg:col-span-2 @3xl:col-span-1 @6xl:col-span-2">
                        <FooterLinkSection
                            title={t('sections.forBuyers', 'For Buyers')}
                            accent="from-primary to-blue-500"
                            iconClass="text-primary/70 group-hover:text-primary"
                            links={BUYER_LINKS}
                            listClass="@xs:grid-cols-2 @3xl:grid-cols-1"
                        />
                    </div>
                    <div className="@6xl:col-span-2">
                        <FooterLinkSection
                            title={t('sections.forSellers', 'For Sellers')}
                            accent="from-green-500 to-emerald-500"
                            iconClass="text-green-500/70 group-hover:text-green-500"
                            links={SELLER_LINKS}
                            rel="nofollow"
                        />
                    </div>
                    <div className="@6xl:col-span-2">
                        <FooterContact />
                    </div>
                    <div className="@lg:col-span-2 @3xl:col-span-3 @6xl:col-span-3">
                        <FooterCountries />
                    </div>
                </div>

                <div className="my-6 @xl:my-8 h-px bg-gradient-to-r from-transparent via-slate-700 to-transparent" />
                <FooterPartners />
                <div className="mb-6 @xl:mb-8 h-px bg-gradient-to-r from-transparent via-slate-700 to-transparent" />
                <FooterBottomBar />
            </div>

            {/* The animated cityscape only spans the full window; a contained footer gets a plain fade. */}
            {!contained ? (
                <FooterCityscape />
            ) : (
                <div className="h-8 bg-gradient-to-t from-slate-950 to-transparent" />
            )}
        </footer>
    );
};

export default Footer;
