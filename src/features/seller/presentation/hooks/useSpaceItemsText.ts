import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { SpaceItemKind } from '@/src/shared/property/spaceItems';
import { MAX_SPACE_ITEMS } from '../../domain/spaceItems';
import type { SpaceItemsText } from '../components/SpaceItemsField';

/** English shown while a locale still lacks the keys. */
const FALLBACK: Record<SpaceItemKind, { label: string; none: string; has: string; add: string; item: string }> = {
  balcony: { label: 'Balcony', none: 'No balcony', has: 'Has balconies', add: 'Add balcony', item: 'Balcony {{n}}' },
  terrace: { label: 'Terrace', none: 'No terrace', has: 'Has a terrace', add: 'Add terrace', item: 'Terrace {{n}}' },
  basement: { label: 'Basement', none: 'No basement', has: 'Has a basement', add: 'Add basement room', item: 'Basement {{n}}' },
  parking: { label: 'Parking', none: 'No parking', has: 'Has parking', add: 'Add parking spot', item: 'Parking spot {{n}}' },
};

/** The words of one kind's field, in the seller's language. */
export const useSpaceItemsText = (kind: SpaceItemKind): SpaceItemsText => {
  const { t } = useTranslation(['seller']);
  return useMemo(() => {
    const base = `seller:createListing.spaces.${kind}`;
    const fallback = FALLBACK[kind];
    return {
      label: t(`${base}.label`, fallback.label),
      none: t(`${base}.none`, fallback.none),
      has: t(`${base}.has`, fallback.has),
      add: t(`${base}.add`, fallback.add),
      item: (n: number) => t(`${base}.item`, { defaultValue: fallback.item, n }),
      nameLabel: t('seller:createListing.spaces.nameLabel', 'Name (optional)'),
      areaLabel: t('seller:createListing.spaces.itemAreaLabel', 'Area (m²)'),
      remove: (name: string) => t('seller:createListing.spaces.remove', { defaultValue: 'Remove {{name}}', name }),
      full: t('seller:createListing.spaces.full', { defaultValue: 'You can add up to {{max}}.', max: MAX_SPACE_ITEMS[kind] }),
    };
  }, [kind, t]);
};
