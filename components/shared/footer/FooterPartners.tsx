import React from 'react';
import { useTranslation } from 'react-i18next';

/** Partner logos. */
const FooterPartners: React.FC = () => {
    const { t } = useTranslation('footer');
    return (
        <div className="mb-6 @xl:mb-8">
            <h4 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-3 @xl:mb-4 text-center">
                {t('partners.title', 'Our Partners')}
            </h4>
            <div className="flex flex-wrap gap-4 @xl:gap-6 justify-center items-center">
                <a
                    href="https://z360-virtual-tour.vercel.app/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block overflow-hidden rounded-xl transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-primary/20"
                    title={t('ui.footer.z360VirtualToursProfessional360', 'Z360 Virtual Tours - Professional 360° Property Tours')}
                >
                    <img
                        src="/images/partners/z360-logo.png"
                        alt={t('ui.footer.z360VirtualTours360Property', 'Z360 Virtual Tours - 360° Property Tours')}
                        className="w-40 @xl:w-52 @3xl:w-64 max-w-full h-auto rounded-xl"
                    />
                </a>
            </div>
        </div>
    );
};

export default FooterPartners;
