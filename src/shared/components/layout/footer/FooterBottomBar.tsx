import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppLink } from '@/src/app/router/AppLink';
import { paths, pathForView, withQuery } from '@/src/app/router/paths';
import type { AppView } from '@/src/shared/types/models';

const viewPath = (view: AppView) => pathForView(view) ?? paths.home();

const LEGAL_LINKS: Array<{ to: string; key: string; fallback: string; rel?: string }> = [
    { to: paths.about(), key: 'links.about', fallback: 'About Us' },
    { to: viewPath('how-it-works'), key: 'links.howItWorks', fallback: 'How It Works' },
    { to: viewPath('privacy'), key: 'legal.privacyPolicy', fallback: 'Privacy Policy' },
    { to: viewPath('terms'), key: 'legal.termsOfService', fallback: 'Terms of Service' },
    { to: viewPath('cookies'), key: 'legal.cookiePolicy', fallback: 'Cookie Policy' },
    { to: viewPath('refund'), key: 'legal.refundPolicy', fallback: 'Refund Policy' },
    { to: viewPath('contact'), key: 'links.contactUs', fallback: 'Contact Us' },
    { to: withQuery(paths.contact(), { topic: 'advertise' }), key: 'links.advertise', fallback: 'Advertise with us', rel: 'nofollow' },
];

/** Copyright line and the about / legal links. */
const FooterBottomBar: React.FC = () => {
    const { t } = useTranslation('footer');
    return (
        <div className="flex flex-col @6xl:flex-row justify-between items-center gap-4 @xl:gap-6">
            <p className="text-slate-500 text-xs @xl:text-sm text-center @6xl:text-left">
                © {new Date().getFullYear()} <span className="font-semibold text-slate-400">BalkanEstate<sup className="text-xs">AI</sup></span>. {t('legal.allRightsReserved', 'All rights reserved.')}
            </p>
            <nav className="flex flex-wrap gap-x-3 gap-y-1 @xl:gap-x-4 @3xl:gap-x-6 justify-center text-xs @xl:text-sm">
                {LEGAL_LINKS.map(({ to, key, fallback, rel }) => (
                    <AppLink
                        key={key}
                        to={to}
                        rel={rel}
                        className="inline-flex items-center min-h-[32px] text-slate-500 hover:text-primary transition-colors whitespace-nowrap"
                    >
                        {t(key, fallback)}
                    </AppLink>
                ))}
            </nav>
        </div>
    );
};

export default FooterBottomBar;
