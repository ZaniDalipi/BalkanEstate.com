import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Typewriter } from '@/src/features/home/presentation/components/effects/typewriter';

/** The heading with its typed word, and the subtitle (with the live listing count once known). */
const HeroTitle: React.FC<{ propertyCount: number | undefined }> = ({ propertyCount }) => {
  const { t } = useTranslation(['home', 'search']);
  const typewriterWords = useMemo(() => [
    t('home:hero.titleHighlight', 'Dream Home'),
    t('home:hero.typewriterWord2', 'Perfect Villa'),
    t('home:hero.typewriterWord3', 'Ideal Apartment'),
    t('home:hero.typewriterWord4', 'New Beginning'),
  ], [t]);

  return (
    <>
      <h1
        className="text-center text-2xl sm:text-4xl md:text-5xl lg:text-6xl landscape:text-3xl font-bold text-slate-900 tracking-tight leading-tight max-w-5xl mx-auto hero-fade-up"
        style={{ minHeight: '2.6em' }}
      >
        <span className="block">
          {t('home:hero.title')}{' '}
          {/* The gradient goes to the Typewriter, which puts it on the span
              holding the glyphs (`background-clip: text` only clips to text the
              styled element renders itself). The Typewriter reserves the width
              of its longest word, measured in the real font, so the line
              cannot reflow as it types. The word always gets its own line,
              centred: whether the longest word fits beside the title depends on
              the language and the screen, and one layout keeps it centred. */}
          <span className="block">
            <Typewriter
              className="text-primary"
              alignClassName="text-center"
              words={typewriterWords}
              speed={80}
              delayBetweenWords={2000}
              cursor={true}
              cursorChar="|"
            />
          </span>
        </span>
        <span className="block text-slate-600 text-xl sm:text-3xl md:text-4xl lg:text-5xl landscape:text-2xl font-semibold">
          {t('home:hero.titleEnd')}
        </span>
      </h1>

      <p
        className="mt-4 sm:mt-5 landscape:mt-2 text-center text-sm sm:text-base md:text-lg landscape:text-sm text-slate-500 max-w-2xl mx-auto leading-relaxed px-2 hero-fade-up"
        style={{ animationDelay: '0.08s' }}
      >
        {propertyCount && propertyCount > 0
          ? t('home:hero.subtitleCount', {
              count: propertyCount,
              defaultValue: 'Discover {{count}} properties across 10 Balkan countries. Search in your own language and talk directly to local agents.',
            })
          : t('home:hero.subtitle', {
              defaultValue: 'Discover properties across 10 Balkan countries. Search in your own language and talk directly to local agents.',
            })}
      </p>
    </>
  );
};

export default HeroTitle;
