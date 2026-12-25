import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import type { FloorplanLevel } from '@/src/shared/types/property.types';
import type { AttributeEntry } from '@/src/shared/property/typeAttributes';
import type { resolveConstruction } from '@/src/shared/property/construction';
import { ATTRIBUTE_DISPLAY } from '@/src/shared/property/attributeDisplay';
import { SoftIcon } from '@/src/shared/illustrations';
import { DetailItem } from '../PropertyCommon';
import { SpaceItemsList } from '../SpaceItemsList';
import { useAttributeText } from './useAttributeText';
import { FloorPlanButton } from './FloorPlanButton';
import { FeatureChips } from './FeatureChips';

interface Props {
  property: Property;
  detailAttributes: AttributeEntry[];
  construction: ReturnType<typeof resolveConstruction>;
  floorPlans: FloorplanLevel[];
  onOpenFloorPlan: () => void;
}

/** "Property details": year built or expected, the type's other attributes, the finish and the floor plan. */
export const DetailsCard: React.FC<Props> = ({ property, detailAttributes, construction, floorPlans, onOpenFloorPlan }) => {
  const { t } = useTranslation(['property', 'agents']);
  const valueText = useAttributeText();
  // A plot has no building, so it has no year built either.
  const isLand = property.propertyType === 'land';

  return (
    <div className="relative bg-white/70 backdrop-blur-md p-6 sm:p-8 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.08)] border border-white/60 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-neutral-50/30 via-transparent to-transparent pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/80 to-transparent" />

      <div className="relative flex items-center gap-3 mb-5">
        <div className="relative w-10 h-10 rounded-xl bg-white/80 backdrop-blur-sm border border-white/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_1px_3px_rgba(0,0,0,0.06)] flex items-center justify-center">
          <SoftIcon name="building" className="w-7 h-7" />
        </div>
        <div>
          <h3 className="text-lg sm:text-xl font-bold text-neutral-900">{t('details.title')}</h3>
          <p className="text-xs text-neutral-400">{t('details.subtitle')}</p>
        </div>
      </div>

      <div className="relative grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
        {!isLand && (
          // A building still going up states its expected year (or only that
          // it is under construction), never a "year built" not yet reached.
          construction.status === 'under-construction' ? (
            <DetailItem illustration="construction" label={t('features.expectedCompletion', 'Expected completion')}>
              {construction.expectedYear ?? t('features.underConstruction', 'Under construction')}
            </DetailItem>
          ) : (
            <DetailItem illustration="yearBuilt" label={t('features.yearBuilt')}>
              {property.yearBuilt}
            </DetailItem>
          )
        )}
        {detailAttributes.map(({ attribute, value }) => {
          const display = ATTRIBUTE_DISPLAY[attribute];
          return (
            <DetailItem
              key={attribute}
              illustration={display.illustration}
              label={t(display.key, display.fallback)}
            >
              {valueText(attribute, value)}
            </DetailItem>
          );
        })}

        {property.furnishing && property.furnishing !== 'any' && (
          <DetailItem illustration="furnishing" label={t('details.furnishing')}>
            <span className="capitalize">{property.furnishing.replace('-', ' ')}</span>
          </DetailItem>
        )}

        {property.heatingType && property.heatingType !== 'any' && property.heatingType !== 'none' && (
          <DetailItem illustration="heating" label={t('details.heating')}>
            <span className="capitalize">{property.heatingType.replace('-', ' ')}</span>
          </DetailItem>
        )}

        {property.condition && property.condition !== 'any' && (
          <DetailItem illustration="condition" label={t('details.condition')}>
            <span className="capitalize">{property.condition.replace('-', ' ')}</span>
          </DetailItem>
        )}

        {property.viewType && property.viewType !== 'any' && (
          <DetailItem illustration="view" label={t('details.view')}>
            <span className="capitalize">{t('details.viewType', { type: property.viewType })}</span>
          </DetailItem>
        )}

        {property.energyRating && property.energyRating !== 'any' && (
          <DetailItem illustration="energy" label={t('details.energyRating')}>
            <span className="font-bold text-lg">{property.energyRating}</span>
          </DetailItem>
        )}

        {property.orientation && property.orientation !== 'any' && (
          <DetailItem illustration="orientation" label={t('details.orientation')}>
            <span className="capitalize">{t(`details.orientations.${property.orientation}`)}</span>
          </DetailItem>
        )}

        {floorPlans.length > 0 && <FloorPlanButton plans={floorPlans} onOpen={onOpenFloorPlan} />}
      </div>

      <SpaceItemsList items={property.spaceItems} />
      <FeatureChips specialFeatures={property.specialFeatures} materials={property.materials} />
    </div>
  );
};
