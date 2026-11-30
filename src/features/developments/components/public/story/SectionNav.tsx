import React from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/src/lib/utils';
import type { NavSection } from '../hero/ResidenceNav';
import { useActiveSection } from './useActiveSection';

interface SectionNavProps {
  sections: NavSection[];
  onSection: (id: string) => void;
}

/** The page's sticky chapter bar; the chapter being read is underlined. */
export const SectionNav: React.FC<SectionNavProps> = ({ sections, onSection }) => {
  const { t } = useTranslation('developments');
  const active = useActiveSection(sections.map((s) => s.id));

  return (
    <nav aria-label={t('explorer.sections', 'Page sections')} className="sticky top-0 z-20 -mx-4 overflow-x-auto border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md [scrollbar-width:none]">
      <ul className="flex gap-1 sm:gap-2">
        {sections.map((s) => {
          const current = s.id === active;
          return (
            <li key={s.id}>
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
                  className={cn(
                    'absolute inset-x-3 bottom-0 h-0.5 origin-left rounded-full bg-primary transition-transform duration-300 motion-reduce:transition-none',
                    current ? 'scale-x-100' : 'scale-x-0'
                  )}
                  aria-hidden="true"
                />
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
