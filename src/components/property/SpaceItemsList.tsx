import React from 'react';
import { useTranslation } from 'react-i18next';
import { groupSpaceItems, spaceItemsSayMore, type SpaceItem } from '@/src/shared/property/spaceItems';
import { SpaceGroupCard } from './SpaceGroupCard';

interface SpaceItemsListProps {
  items: readonly SpaceItem[] | undefined;
}

/**
 * A listing's balconies, terraces, basement rooms and parking spots, one card
 * per kind, each listing its spaces by the seller's names ("Rooftop · 30 m²")
 * or numbered ("Terrace 2") where the seller gave none. Shown only when the
 * items say more than the plain counts would.
 */
export const SpaceItemsList: React.FC<SpaceItemsListProps> = ({ items }) => {
  const { t } = useTranslation(['property']);
  if (!spaceItemsSayMore(items)) return null;

  return (
    <section className="relative mt-6 border-t border-neutral-200 pt-5" aria-labelledby="space-items-title">
      <h4 id="space-items-title" className="text-sm font-semibold text-neutral-700 mb-3">
        {t('details.spaceItems', 'Balconies, terraces, basement & parking')}
      </h4>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {groupSpaceItems(items).map((group) => (
          <SpaceGroupCard key={group.kind} group={group} />
        ))}
      </ul>
    </section>
  );
};

export default SpaceItemsList;
