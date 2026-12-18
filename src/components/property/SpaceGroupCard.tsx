import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import { ATTRIBUTE_DISPLAY } from '@/src/shared/property/attributeDisplay';
import { SPACE_ITEM_FIELDS, spaceItemName, type SpaceGroup, type SpaceItemKind } from '@/src/shared/property/spaceItems';
import type { TypeAttribute } from '@/src/shared/property/typeAttributes';

interface SpaceGroupCardProps {
  group: SpaceGroup;
}

const KIND_ICON: Record<SpaceItemKind, SoftIconName> = {
  balcony: 'balcony',
  terrace: 'sun',
  basement: 'cube',
  parking: 'car',
};

const KIND_TONE: Record<SpaceItemKind, string> = {
  balcony: 'from-sky-50/80',
  terrace: 'from-amber-50/80',
  basement: 'from-slate-50/80',
  parking: 'from-indigo-50/80',
};

const DEFAULT_NAME: Record<SpaceItemKind, string> = {
  balcony: 'Balcony {{n}}',
  terrace: 'Terrace {{n}}',
  basement: 'Basement {{n}}',
  parking: 'Parking spot {{n}}',
};

/**
 * One kind of space — the balconies, say — as a card: how many and their
 * total size up top, then each one by its name (or number) and size.
 */
export const SpaceGroupCard: React.FC<SpaceGroupCardProps> = ({ group }) => {
  const { t } = useTranslation(['property', 'seller']);
  const { kind, items, totalArea } = group;
  const title = ATTRIBUTE_DISPLAY[SPACE_ITEM_FIELDS[kind].count as TypeAttribute];

  return (
    <li className={`rounded-2xl border border-neutral-200/80 bg-gradient-to-br ${KIND_TONE[kind]} to-white/70 p-4`}>
      <div className="flex items-center gap-3">
        <SoftIcon name={KIND_ICON[kind]} className="w-9 h-9 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-neutral-900 truncate">{t(title.key, title.fallback)}</p>
          {totalArea > 0 && (
            <p className="text-xs text-neutral-500">
              {t('details.spaceTotal', { defaultValue: '{{area}} m² in total', area: totalArea })}
            </p>
          )}
        </div>
        <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-sm font-bold text-neutral-800 shadow-sm">
          {items.length}
        </span>
      </div>
      <ul className="mt-3 divide-y divide-neutral-200/70 border-t border-neutral-200/70">
        {items.map((item, index) => (
          <li key={index} className="flex items-baseline justify-between gap-3 py-2 text-sm">
            <span className="min-w-0 truncate text-neutral-700">
              {spaceItemName(item, index, (n) =>
                t(`seller:createListing.spaces.${kind}.item`, { defaultValue: DEFAULT_NAME[kind], n }),
              )}
            </span>
            {item.area ? <span className="shrink-0 font-medium text-neutral-900">{item.area} m²</span> : null}
          </li>
        ))}
      </ul>
    </li>
  );
};

export default SpaceGroupCard;
