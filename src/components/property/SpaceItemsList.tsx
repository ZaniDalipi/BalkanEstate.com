import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import { SPACE_ITEM_KINDS, itemsOfKind, spaceItemName, type SpaceItem, type SpaceItemKind } from '@/src/shared/property/spaceItems';

interface SpaceItemsListProps {
  items: readonly SpaceItem[] | undefined;
}

const KIND_ICON: Record<SpaceItemKind, SoftIconName> = {
  balcony: 'balcony',
  terrace: 'sun',
  basement: 'cube',
  parking: 'car',
};

const DEFAULT_NAME: Record<SpaceItemKind, string> = {
  balcony: 'Balcony {{n}}',
  terrace: 'Terrace {{n}}',
  basement: 'Basement {{n}}',
  parking: 'Parking spot {{n}}',
};

/** Worth a list only when it says more than the counts already shown: a name or a size. */
const saysMore = (items: readonly SpaceItem[]): boolean => items.some((item) => item.name || item.area);

/**
 * A listing's balconies, terraces, basement rooms and parking spots one by
 * one, under the seller's names ("Rooftop · 30 m²") or numbered
 * ("Terrace 2") where the seller gave none.
 */
export const SpaceItemsList: React.FC<SpaceItemsListProps> = ({ items }) => {
  const { t } = useTranslation(['property', 'seller']);
  if (!items || !saysMore(items)) return null;

  return (
    <section className="relative mt-5" aria-labelledby="space-items-title">
      <h4 id="space-items-title" className="text-sm font-semibold text-neutral-700 mb-2">
        {t('details.spaceItems', 'Balconies, terraces, basement & parking')}
      </h4>
      <ul className="flex flex-wrap gap-2">
        {SPACE_ITEM_KINDS.flatMap((kind) =>
          itemsOfKind(items, kind).map((item, index) => {
            const name = spaceItemName(item, index, (n) =>
              t(`seller:createListing.spaces.${kind}.item`, { defaultValue: DEFAULT_NAME[kind], n }),
            );
            return (
              <li
                key={`${kind}-${index}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white/80 px-3 py-1.5 text-sm text-neutral-700"
              >
                <SoftIcon name={KIND_ICON[kind]} className="w-5 h-5" />
                <span className="font-medium">{name}</span>
                {item.area ? <span className="text-neutral-500">· {item.area} m²</span> : null}
              </li>
            );
          }),
        )}
      </ul>
    </section>
  );
};

export default SpaceItemsList;
