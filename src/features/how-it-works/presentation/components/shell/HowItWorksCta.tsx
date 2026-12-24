import React from 'react';
import { useTranslation } from 'react-i18next';

/** The closing call to action. */
const HowItWorksCta: React.FC = () => {
  const { t } = useTranslation(['howItWorks']);
  return (
    <>
      {/* CTA Section */}
      <div className="bg-primary py-16 relative overflow-hidden">
        {/* 3D Decorative Elements */}

        <div className="max-w-4xl mx-auto px-4 text-center text-white relative z-10">
          <h2 className="text-3xl font-bold mb-4">{t('howItWorks:cta.title')}</h2>
          <p className="text-lg text-white/80 mb-8">
            {t('howItWorks:cta.subtitle')}
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <a
              href="/"
              className="px-8 py-3 bg-white text-primary font-semibold rounded-xl hover:bg-neutral-100 transition-colors"
            >
              {t('howItWorks:cta.browseProperties')}
            </a>
            <a
              href="/create-listing"
              className="px-8 py-3 bg-white/20 text-white font-semibold rounded-xl hover:bg-white/30 transition-colors border border-white/30"
            >
              {t('howItWorks:cta.listProperty')}
            </a>
          </div>
        </div>
      </div>
    </>
  );
};

export default HowItWorksCta;
