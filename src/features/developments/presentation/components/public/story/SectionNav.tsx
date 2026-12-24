import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { cn } from '@/src/shared/utils/cn';
import type { NavSection } from '../hero/ResidenceNav';
import { useActiveSection } from './useActiveSection';
import { useScrollEdges } from './useScrollEdges';
import { CallSalesButton } from './contact/CallSalesButton';

interface SectionNavProps {
  sections: NavSection[];
  onSection: (id: string) => void;
  /** Shows "View apartments" at the bar's end (from tablet up). */
  onViewHomes?: () => void;
  /** The sales number, kept in reach while scrolling (from tablet up; phones have the bottom bar). */
  phone?: string;
}

/** Where the chapter list fades out: at whichever edge has more chapters hidden. */
const edgeMask = (start: boolean, end: boolean): string | undefined =>
  start || end ? `linear-gradient(90deg, ${start ? 'transparent, #000 32px' : '#000'}, ${end ? '#000 calc(100% - 40px), transparent' : '#000'})` : undefined;

/**
 * The page's one sticky bar, as a floating liquid-glass capsule (the app's
 * `thumb-glass`): its chapters, the one being read sitting in a tinted glass
 * pill that glides from chapter to chapter and is kept in view, the list
 * fading out where more chapters hide, then the sales number and the way to
 * the apartments.
 */
export const SectionNav: React.FC<SectionNavProps> = ({ sections, onSection, onViewHomes, phone }) => {
  const { t } = useTranslation('developments');
  const reduced = useReducedMotion();
  const active = useActiveSection(sections.map((s) => s.id));
  const listRef = useRef<HTMLUListElement>(null);
  const edges = useScrollEdges(listRef);
  const mask = edgeMask(edges.start, edges.end);

  // Keep the current chapter visible in the bar (phones scroll it sideways).
  useEffect(() => {
    const list = listRef.current;
    const item = active ? list?.querySelector<HTMLElement>(`[data-section="${active}"]`) : null;
    if (!list || !item) return;
    const left = item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2;
    list.scrollTo?.({ left: Math.max(0, left), behavior: reduced ? 'auto' : 'smooth' });
  }, [active, reduced]);

  return (
    <nav aria-label={t('explorer.sections', 'Page sections')} className="sticky top-2 z-20 -mx-1 my-2 sm:-mx-2">
      <div className="thumb-glass relative flex items-center gap-1 rounded-full p-1.5">
        <ul
          ref={listRef}
          className="flex min-w-0 flex-1 gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
        >
          {sections.map((s) => {
            const current = s.id === active;
            return (
              <li key={s.id} data-section={s.id} className="relative">
                {current && (
                  <motion.span
                    layoutId="residence-chapter-pill"
                    className="thumb-glass-tint absolute inset-0 rounded-full"
                    transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 36 }}
                    aria-hidden="true"
                  />
                )}
                <button
                  type="button"
                  onClick={() => onSection(s.id)}
                  aria-current={current ? 'location' : undefined}
                  className={cn(
                    'relative min-h-[40px] whitespace-nowrap rounded-full px-3.5 text-sm font-medium transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                    current ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  {s.label}
                </button>
              </li>
            );
          })}
        </ul>
        {phone && (
          <div className="hidden md:block">
            <CallSalesButton phone={phone} variant="glass-light" />
          </div>
        )}
        {onViewHomes && (
          <button
            type="button"
            onClick={onViewHomes}
            className="thumb-glass-tint hidden min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 md:inline-flex"
          >
            {t('immersive.cta', 'View apartments')}
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </nav>
  );
};
