import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppLink } from '@/src/app/router/AppLink';
import { paths, pathForView } from '@/src/app/router/paths';
import FooterHeading from './FooterHeading';
import { FOOTER_LINK_FALLBACKS, type FooterLink } from './footerData';

interface FooterLinkSectionProps {
    title: string;
    accent: string;
    /** Icon colour classes, resting and hovered. */
    iconClass: string;
    links: FooterLink[];
    rel?: string;
    /** Classes for the list; lets a long list flow into two columns when the column is wide. */
    listClass?: string;
}

/**
 * A titled list of footer links. Every entry is a real <a href> (AppLink):
 * crawlers follow hrefs, not click handlers.
 */
const FooterLinkSection: React.FC<FooterLinkSectionProps> = ({ title, accent, iconClass, links, rel, listClass = '' }) => {
    const { t } = useTranslation('footer');
    return (
        <div className="min-w-0">
            <FooterHeading accent={accent}>{title}</FooterHeading>
            <ul className={`grid grid-cols-1 gap-x-4 gap-y-2 @xl:gap-y-2.5 ${listClass}`}>
                {links.map(({ icon: Icon, labelKey, view, to }) => (
                    <li key={labelKey} className="min-w-0">
                        <AppLink
                            to={to ?? pathForView(view ?? 'home') ?? paths.home()}
                            rel={rel}
                            className="group flex items-center gap-2 @xl:gap-2.5 min-h-[28px] text-slate-400 hover:text-white transition-colors duration-200 text-left w-full"
                        >
                            <Icon className={`w-3.5 h-3.5 @xl:w-4 @xl:h-4 transition-colors flex-shrink-0 ${iconClass}`} />
                            <span className="min-w-0 text-xs @xl:text-sm group-hover:translate-x-1 transition-transform duration-200">
                                {t(labelKey, FOOTER_LINK_FALLBACKS[labelKey] ?? labelKey.split('.')[1])}
                            </span>
                        </AppLink>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default FooterLinkSection;
