import React from 'react';
import { useTranslation } from 'react-i18next';
import { LogoIcon, FacebookIcon, WhatsappIcon, InstagramIcon, TikTokIcon } from '../../../constants';
import { CONTACT_CONFIG } from '@/src/shared/config/contact';

const SOCIAL_LINKS = [
    { icon: InstagramIcon, href: CONTACT_CONFIG.social.instagram, label: 'Instagram', color: 'hover:bg-pink-600' },
    { icon: TikTokIcon, href: CONTACT_CONFIG.social.tiktok, label: 'TikTok', color: 'hover:bg-slate-600' },
    { icon: FacebookIcon, href: 'https://facebook.com/balkanestateai', label: 'Facebook', color: 'hover:bg-blue-600' },
    { icon: WhatsappIcon, href: `https://wa.me/${CONTACT_CONFIG.social.whatsappNumber}`, label: 'WhatsApp', color: 'hover:bg-green-500' },
];

/** Logo, tagline, Product Hunt badge and social links. */
const FooterBrand: React.FC = () => {
    const { t } = useTranslation('footer');
    return (
        <div className="min-w-0 space-y-4 @xl:space-y-5">
            <div className="flex items-center gap-3">
                <div className="p-2 @xl:p-2.5 bg-gradient-to-br from-primary to-blue-600 rounded-xl shadow-lg shadow-primary/20 flex-shrink-0">
                    <LogoIcon className="w-5 h-5 @xl:w-6 @xl:h-6 text-white" />
                </div>
                <h2 className="text-xl @xl:text-2xl font-bold whitespace-nowrap">
                    Balkan<span className="text-primary">Estate</span><sup className="text-primary text-xs @xl:text-sm font-bold ml-0.5">AI</sup>
                </h2>
            </div>

            <p className="text-slate-400 leading-relaxed text-xs @xl:text-sm max-w-prose">
                {t('tagline', 'Your AI-powered real estate platform for the Balkans. Find your dream property across 10 countries with intelligent search and personalized recommendations.')}
            </p>

            <a
                href="https://www.producthunt.com/@balkanestateai"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 @xl:gap-2 bg-gradient-to-r from-orange-500/20 to-red-500/20 border border-orange-500/30 rounded-full px-3 @xl:px-4 py-1.5 @xl:py-2 hover:from-orange-500/30 hover:to-red-500/30 transition-all duration-300 group"
            >
                <svg className="w-3.5 h-3.5 @xl:w-4 @xl:h-4 flex-shrink-0 text-orange-400 group-hover:text-orange-300 transition-colors" viewBox="0 0 40 40" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M20 0C8.954 0 0 8.954 0 20s8.954 20 20 20 20-8.954 20-20S31.046 0 20 0zm0 36.8C10.728 36.8 3.2 29.272 3.2 20S10.728 3.2 20 3.2 36.8 10.728 36.8 20 29.272 36.8 20 36.8zm3.2-22.4h-8v11.2h4.8v-3.2h3.2c2.648 0 4.8-2.152 4.8-4.8s-2.152-4.8-4.8-4.8zm0 6.4H20v-3.2h3.2c.884 0 1.6.716 1.6 1.6s-.716 1.6-1.6 1.6z"/>
                </svg>
                <span className="text-xs @xl:text-sm font-medium text-slate-300 group-hover:text-white transition-colors">{t('ui.footer.findUsOnProductHunt', 'Find us on Product Hunt')}</span>
            </a>

            <div className="flex flex-wrap gap-2 @xl:gap-3 pt-1 @xl:pt-2">
                {SOCIAL_LINKS.map(({ icon: Icon, href, label, color }) => (
                    <a
                        key={label}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`p-2.5 bg-slate-700/50 ${color} rounded-lg @xl:rounded-xl transition-all duration-300 group hover:scale-110 hover:shadow-lg`}
                        aria-label={label}
                    >
                        <Icon className="w-5 h-5 text-slate-300 group-hover:text-white transition-colors" />
                    </a>
                ))}
            </div>
        </div>
    );
};

export default FooterBrand;
