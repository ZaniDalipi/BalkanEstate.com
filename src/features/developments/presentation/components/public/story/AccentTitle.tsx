import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/src/shared/utils/cn';
import { splitAtToken } from '../../../../domain/splitAtToken';

/** Stands in for the highlighted words in a translated title: `t(key, { accent: ACCENT })`. */
export const ACCENT = '⁣accent⁣';

interface AccentTitleProps {
  /** The translated title, holding `ACCENT` where the highlighted words go. */
  text: string;
  /** The highlighted words. */
  accent: string;
  id?: string;
  as?: 'h2' | 'h3';
  tone?: 'paper' | 'night';
  className?: string;
}

/**
 * An editorial serif title with a few words set in italic and swept with a
 * highlighter as it scrolls into view. The sweep is a background, so it
 * follows the words across lines; with reduced motion it is simply there.
 */
export const AccentTitle: React.FC<AccentTitleProps> = ({ text, accent, id, as = 'h2', tone = 'paper', className }) => {
  const reduced = useReducedMotion();
  const parts = splitAtToken(text, ACCENT);
  const Tag = as;
  const marker = tone === 'night' ? 'rgba(96,165,250,0.35)' : 'rgba(2,82,205,0.14)';
  const accentEl = (
    <motion.em
      className={cn('box-decoration-clone px-1 font-medium italic', tone === 'night' ? 'text-sky-200' : 'text-primary')}
      style={{ backgroundImage: `linear-gradient(${marker}, ${marker})`, backgroundRepeat: 'no-repeat', backgroundPosition: '0 88%' }}
      initial={{ backgroundSize: reduced ? '100% 38%' : '0% 38%' }}
      whileInView={{ backgroundSize: '100% 38%' }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.9, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
    >
      {accent}
    </motion.em>
  );
  return (
    <Tag
      id={id}
      className={cn(
        'font-display text-[2rem] font-medium leading-[1.12] tracking-tight sm:text-[2.6rem] lg:text-5xl',
        tone === 'night' ? 'text-white' : 'text-slate-900',
        className
      )}
    >
      {parts ? (
        <>
          {parts.before}
          {accentEl}
          {parts.after}
        </>
      ) : (
        text
      )}
    </Tag>
  );
};
