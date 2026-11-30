import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowDown } from 'lucide-react';
import { cn } from '@/src/lib/utils';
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

/**
 * The page's one sticky bar: its chapters, the one being read underlined and
 * kept in view, fades where more chapters hide off the edge, and the way to
 * the apartments.
 */
export const SectionNav: React.FC<SectionNavProps> = ({ sections, onSection, onViewHomes, phone }) => {
  const { t } = useTranslation('developments');
  const active = useActiveSection(sections.map((s) => s.id));
  const listRef = useRef<HTMLUListElement>(null);
  const edges = useScrollEdges(listRef);

  // Keep the current chapter visible in the bar (phones scroll it sideways).
  useEffect(() => {
    const list = listRef.current;
    const item = active ? list?.querySelector<HTMLElement>(`[data-section="${active}"]`) : null;
    if (!list || !item) return;
    const left = item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2;
    list.scrollTo?.({ left: Math.max(0, left), behavior: 'smooth' });
  }, [active]);

  return (
    <nav aria-label={t('explorer.sections', 'Page sections')} className="sticky top-0 z-20 -mx-4 flex items-center border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md">
      <div className="relative min-w-0 flex-1">
        <ul ref={listRef} className="flex gap-1 overflow-x-auto [scrollbar-width:none] sm:gap-2 [&::-webkit-scrollbar]:hidden">
          {sections.map((s) => {
            const current = s.id === active;
            return (
              <li key={s.id} data-section={s.id}>
                <button
                  type="button"
                  onClick={() => onSection(s.id)}
                  aria-current={current ? 'location' : undefined}
                  className={cn(
                    'relative min-h-[52px] whitespace-nowrap px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary',
                    current ? 'text-slate-900' : 'text-slate-500 hover:text-slate-900'
                  )}
                >
                  {s.label}
                  <span
                    className={cn('absolute inset-x-3 bottom-0 h-0.5 origin-left rounded-full bg-primary transition-transform duration-300 motion-reduce:transition-none', current ? 'scale-x-100' : 'scale-x-0')}
                    aria-hidden="true"
                  />
                </button>
              </li>
            );
          })}
        </ul>
        <span className={cn('pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-white to-transparent transition-opacity', edges.start ? 'opacity-100' : 'opacity-0')} aria-hidden="true" />
        <span className={cn('pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-white to-transparent transition-opacity', edges.end ? 'opacity-100' : 'opacity-0')} aria-hidden="true" />
      </div>
      {phone && (
        <div className="ml-3 hidden md:block">
          <CallSalesButton phone={phone} variant="soft" />
        </div>
      )}
      {onViewHomes && (
        <button
          type="button"
          onClick={onViewHomes}
          className="ml-3 hidden min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 md:inline-flex"
        >
          {t('immersive.cta', 'View apartments')}
          <ArrowDown className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </nav>
  );
};
