import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AppleHelloEnglishEffect } from '@/src/app/components/apple-hello-effect';

/* ------------------------------------------------------------------ */
/*  HelloGreeting                                                      */
/*  Apple-style handwritten "hello" drawn with SVG path animation.     */
/* ------------------------------------------------------------------ */
interface HelloGreetingProps {
  onComplete?: () => void;
  userName?: string;
}

export const HelloGreeting: React.FC<HelloGreetingProps> = ({ onComplete, userName }) => {
  const [showName, setShowName] = useState(false);
  const [fontReady, setFontReady] = useState(false);

  /* The name is written in Pacifico to match the handwritten "hello". Giving
     the face a chance to arrive first avoids revealing the name in a fallback
     and then snapping to the script mid-animation. Best effort only: the wait
     is capped, and every path resolves, so a slow or blocked font request
     delays the name briefly rather than stalling the splash. */
  useEffect(() => {
    if (!userName) return;
    let cancelled = false;
    const ready = () => { if (!cancelled) setFontReady(true); };
    const timer = setTimeout(ready, 1200);
    if (document.fonts?.load) {
      document.fonts.load('400 48px Pacifico', userName).then(ready, ready);
    } else {
      ready();
    }
    return () => { cancelled = true; clearTimeout(timer); };
  }, [userName]);

  const handleHelloAnimComplete = useCallback(() => {
    if (userName) {
      setShowName(true);
    } else {
      onComplete?.();
    }
  }, [userName, onComplete]);

  return (
    <div className="flex flex-col items-center justify-center">
      <AppleHelloEnglishEffect
        className="h-24 sm:h-32 md:h-40 lg:h-48 text-neutral-800"
        speed={0.5}
        onAnimationComplete={handleHelloAnimComplete}
      />
      <AnimatePresence>
        {showName && fontReady && userName && (
          <motion.p
            /* Written on left-to-right like the "hello" stroke, rather than
               faded in: same easing, and no `tracking-*`, which would pull the
               joined script letters apart.

               Every inset but the animating one is negative, and the line box
               is padded out: Pacifico's ascenders, descenders and entry/exit
               swashes all overhang the text box, and a clip pinned to that box
               shaves them — the tail of a `g`, the top of an `l`. */
            initial={{ clipPath: 'inset(-30% 100% -30% -10%)', opacity: 0 }}
            animate={{ clipPath: 'inset(-30% -10% -30% -10%)', opacity: 1 }}
            transition={{
              clipPath: { duration: 0.9, ease: 'easeInOut' },
              opacity: { duration: 0.25 },
            }}
            className="mt-3 px-6 py-2 leading-[1.6] text-4xl sm:text-5xl md:text-6xl"
            style={{
              fontFamily: "'Pacifico', 'Snell Roundhand', 'Brush Script MT', cursive",
              color: '#0252CD',
            }}
            onAnimationComplete={() => {
              setTimeout(() => onComplete?.(), 150);
            }}
          >
            {userName}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
};
