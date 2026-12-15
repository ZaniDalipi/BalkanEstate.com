import React from 'react';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';

export type TagTone = 'emerald' | 'primary' | 'violet' | 'sky';

const TONES: Record<TagTone, { card: string; tag: string }> = {
  emerald: { card: 'from-emerald-50/50 to-white border-emerald-100', tag: 'text-emerald-700 border-emerald-200 hover:border-emerald-300' },
  primary: { card: 'from-primary/5 to-white border-primary/10', tag: 'text-primary border-primary/20 hover:border-primary/40' },
  violet: { card: 'from-violet-50/50 to-white border-violet-100', tag: 'text-violet-700 border-violet-200 hover:border-violet-300' },
  sky: { card: 'from-sky-50/50 to-white border-sky-100', tag: 'text-sky-700 border-sky-200 hover:border-sky-300' },
};

interface TagListCardProps {
  icon: SoftIconName;
  title: string;
  items?: string[];
  tone: TagTone;
}

/** A titled card of tags (service areas, specialties, languages…); nothing when the list is empty. */
const TagListCard: React.FC<TagListCardProps> = ({ icon, title, items, tone }) => {
  if (!items || items.length === 0) return null;
  const style = TONES[tone];
  return (
    <div className={`bg-gradient-to-br ${style.card} rounded-xl p-5 border`}>
      <div className="flex items-center gap-2 mb-3">
        <SoftIcon name={icon} className="w-6 h-6 flex-shrink-0" />
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
      </div>
      <div className="flex flex-wrap gap-2">
        {items.map((item, index) => (
          <span key={index} className={`px-3 py-1.5 bg-white ${style.tag} rounded-lg text-xs font-semibold border shadow-sm hover:shadow-md transition-all cursor-default`}>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
};

export default TagListCard;
