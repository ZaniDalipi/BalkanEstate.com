import React from 'react';
import { useTranslation } from 'react-i18next';

/** The page header: title, subtitle and the wave. */
const HowItWorksHero: React.FC = () => {
  const { t } = useTranslation(['howItWorks']);
  return (
    <>
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-primary text-white">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyem0wLTRoLTEydi0yaDEydjJ6bS0xMi0xMGgxMnYySDI0di0yem0xMiA2SDI0di0yaDEydjJ6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-30"></div>


        <div className="max-w-6xl mx-auto px-4 py-16 md:py-24 landscape:py-8 relative">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-4 landscape:text-2xl">
              {t('howItWorks:hero.title')}
            </h1>
            <p className="text-xl text-white/80 max-w-2xl mx-auto">
              {t('howItWorks:hero.subtitle')}
            </p>
          </div>
        </div>
        {/* Wave decoration */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 100V0C240 66 480 100 720 100C960 100 1200 66 1440 0V100H0Z" fill="#fafafa"/>
          </svg>
        </div>
      </div>
    </>
  );
};

export default HowItWorksHero;
