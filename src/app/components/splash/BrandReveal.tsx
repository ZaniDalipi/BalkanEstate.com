import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { SplashLogo } from './SplashLogo';

/* ------------------------------------------------------------------ */
/*  BrandReveal                                                        */
/*  Logo on the left, "BalkanEstate" as one word, ".AI" superscript.   */
/*  Revealed with a smooth left-to-right clip animation.               */
/* ------------------------------------------------------------------ */
interface BrandRevealProps {
  onComplete?: () => void;
}

export const BrandReveal: React.FC<BrandRevealProps> = ({ onComplete }) => {
  const { t } = useTranslation(['common']);
  const [showAI, setShowAI] = useState(false);
  const [showTagline, setShowTagline] = useState(false);

  return (
    <div className="flex flex-col items-center">
      {/* Logo + wordmark row */}
      <div className="flex items-center gap-3 sm:gap-4 md:gap-5">
        {/* Logo — scales up first */}
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          <SplashLogo className="w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 lg:w-24 lg:h-24" />
        </motion.div>

        {/* Text — revealed left-to-right like being written */}
        <div className="flex items-baseline">
          {/* "Balkan" — clips in from left */}
          <motion.span
            initial={{ clipPath: 'inset(0 100% 0 0)' }}
            animate={{ clipPath: 'inset(0 0% 0 0)' }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
            className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold tracking-tight text-neutral-900"
            style={{ fontFamily: "'SF Pro Display', system-ui, -apple-system, sans-serif" }}
          >
            Balkan
          </motion.span>

          {/* "Estate" — clips in right after */}
          <motion.span
            initial={{ clipPath: 'inset(0 100% 0 0)' }}
            animate={{ clipPath: 'inset(0 0% 0 0)' }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
            className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold tracking-tight"
            style={{
              fontFamily: "'SF Pro Display', system-ui, -apple-system, sans-serif",
              color: '#0252CD',
            }}
            onAnimationComplete={() => setShowAI(true)}
          >
            Estate
          </motion.span>

          {/* ".AI" — gradient blue-to-cyan, pops in */}
          <motion.sup
            initial={{ opacity: 0, scale: 0.6, x: -4 }}
            animate={showAI ? { opacity: 1, scale: 1, x: 0 } : {}}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-semibold ml-1"
            style={{
              fontFamily: "'SF Pro Display', system-ui, -apple-system, sans-serif",
              color: '#0252CD',
            }}
            onAnimationComplete={() => { if (showAI) setShowTagline(true); }}
          >
            {t('common:ui.splashScreen.ai', '.AI')}
          </motion.sup>
        </div>
      </div>

      {/* Tagline */}
      <motion.p
        initial={{ opacity: 0, y: 6 }}
        animate={showTagline ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="mt-4 sm:mt-5 md:mt-6 text-xs sm:text-sm md:text-base text-neutral-400 font-light tracking-wide"
        onAnimationComplete={() => { if (showTagline && onComplete) onComplete(); }}
      >
        {t('common:splash.tagline')}
      </motion.p>
    </div>
  );
};
