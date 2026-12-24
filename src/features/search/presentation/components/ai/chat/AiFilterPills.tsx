import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AiSearchQuery } from '@/src/shared/types/models';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import { priceRangeLabel, propertyTypeIcon } from '../../../../domain/aiAssistant';

const FilterPill: React.FC<{ children: React.ReactNode; delay?: number; icon?: SoftIconName }> = ({ children, delay = 0, icon }) => (
  <div className={`anim-chip-in inline-flex items-center gap-1 bg-white/80 backdrop-blur-sm text-neutral-700 text-xs font-semibold ${icon ? 'pl-2' : 'pl-3'} pr-3 py-1.5 rounded-full border border-neutral-200/60 shadow-sm`} style={{ animationDelay: `${delay}ms` }}>
    {icon && <SoftIcon name={icon} className="w-4 h-4 flex-shrink-0" />}
    {children}
  </div>
);

/** The assistant's search as pills, each set criterion in turn, entering 50ms apart. */
const AiFilterPills: React.FC<{ query: AiSearchQuery }> = ({ query }) => {
  const { t } = useTranslation(['search']);
  const price = priceRangeLabel(query);
  const pills: { key: string; icon?: SoftIconName; content: React.ReactNode }[] = [];
  if (query.location) pills.push({ key: 'loc', icon: 'pin', content: query.location });
  if (query.country) pills.push({ key: 'co', icon: 'globe', content: query.country });
  if (query.propertyType) pills.push({ key: 'ty', icon: propertyTypeIcon(query.propertyType), content: query.propertyType });
  if (price) pills.push({ key: 'pr', content: price });
  if (query.beds) pills.push({ key: 'bd', icon: 'bed', content: <>{query.beds}+ {t('ai.beds')}</> });
  if (query.baths) pills.push({ key: 'ba', icon: 'bath', content: <>{query.baths}+ {t('ai.baths')}</> });
  if (query.livingRooms) pills.push({ key: 'lr', icon: 'sofa', content: <>{query.livingRooms}+ {t('ai.living')}</> });
  if (query.sellerType) {
    pills.push({
      key: 'se',
      icon: query.sellerType === 'agent' ? 'users' : 'user',
      content: query.sellerType === 'agent' ? t('search:ui.aiSearch.agent', 'Agent') : t('search:ui.aiSearch.private', 'Private'),
    });
  }
  return (
    <>
      {pills.map((p, i) => <FilterPill key={p.key} delay={(i + 1) * 50} icon={p.icon}>{p.content}</FilterPill>)}
    </>
  );
};

export default AiFilterPills;
