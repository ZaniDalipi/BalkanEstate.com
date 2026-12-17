import React from 'react';
import { useTranslation } from 'react-i18next';
import { GlobeAltIcon } from '../../../constants';
import { AppLink } from '@/src/app/router/AppLink';
import { paths } from '@/src/app/router/paths';
import { COUNTRY_GUIDES } from '@/src/features/guides/data/countryGuides';
import FooterHeading from './FooterHeading';
import { BALKAN_COUNTRIES } from './footerData';

const guideSlugFor = (countryName: string) =>
    COUNTRY_GUIDES.find((g) => g.country === countryName)?.slug;

/** One chip per country, linking to its buying guide. */
const FooterCountries: React.FC = () => {
    const { t } = useTranslation('footer');
    return (
        <div className="min-w-0">
            <FooterHeading accent="from-amber-500 to-orange-500">
                <GlobeAltIcon className="w-3.5 h-3.5 @xl:w-4 @xl:h-4 flex-shrink-0" />
                {t('sections.countriesWeServe', 'Countries We Serve')}
            </FooterHeading>
            {/* auto-fill: as many chips per row as fit, so names are never cut or overlapped */}
            <div className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-1.5">
                {BALKAN_COUNTRIES.map((country) => (
                    <AppLink
                        key={country.code}
                        to={paths.guide(guideSlugFor(country.name) ?? country.name.toLowerCase())}
                        className="min-w-0 flex items-center gap-1.5 min-h-[32px] bg-slate-700/30 hover:bg-slate-700/60 px-2.5 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white transition-colors duration-200 text-left group"
                        title={t('countryGuideTitle', 'Buying property in {{country}}', { country: country.name })}
                    >
                        <span className="text-sm leading-none flex-shrink-0" aria-hidden="true">{country.flag}</span>
                        <span className="min-w-0 truncate group-hover:translate-x-0.5 transition-transform duration-200">{country.label}</span>
                    </AppLink>
                ))}
            </div>
        </div>
    );
};

export default FooterCountries;
