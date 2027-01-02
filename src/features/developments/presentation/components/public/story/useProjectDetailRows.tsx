import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Development, DevelopmentBuilding } from '../../../../domain/types';
import type { ResidenceFigures } from '../../../../domain/residenceStory';
import { rangeOf } from '../../../../domain/residenceStory';
import { residenceTimeline } from '../../../../domain/timeline';
import { formatArea, formatNumber, formatPrice } from '../../../../domain/format';
import { safeWebHref, siteLabel } from '../../../../domain/builderLinks';
import { externalHref } from '@/src/shared/utils/externalUrl';

export interface DetailRow {
  key: string;
  label: string;
  value: React.ReactNode;
}

/** The spec sheet's rows, each only when the residence says something about it. */
export function useProjectDetailRows(development: Development, figures: ResidenceFigures, buildings: DevelopmentBuilding[], currency = 'EUR'): DetailRow[] {
  const { t, i18n } = useTranslation('developments');
  const timeline = residenceTimeline(development, i18n.language);
  const basement = rangeOf(buildings.map((b) => b.basementLevels))?.max;
  const address = [development.address, development.municipality, development.city, development.country].filter(Boolean).join(', ');
  const website = safeWebHref(development.website);
  const { area } = figures;

  const rows: Array<DetailRow | false> = [
    { key: 'status', label: t('wizard.constructionStatus', 'Construction status'), value: t(`construction.${development.constructionStatus}`) },
    !!timeline && {
      key: 'timeline',
      label: timeline.kind === 'built' ? t('detail.yearBuilt', 'Year built') : t('detail.completion', 'Expected completion'),
      value: timeline.kind === 'built' ? timeline.year : timeline.date,
    },
    { key: 'category', label: t('wizard.category', 'Category'), value: t(`category.${development.category}`) },
    figures.buildings > 0 && { key: 'buildings', label: t('detail.buildings', 'Buildings'), value: figures.buildings },
    !!figures.maxFloors && { key: 'floors', label: t('story.figures.floors', 'Storeys'), value: figures.maxFloors },
    !!basement && { key: 'basement', label: t('story.details.basement', 'Underground levels'), value: basement },
    figures.homes > 0 && { key: 'homes', label: t('story.figures.homes', 'Homes'), value: formatNumber(figures.homes) },
    !!area && { key: 'area', label: t('story.figures.area', 'Sizes'), value: area.min === area.max ? formatArea(area.min) : `${formatArea(area.min)} – ${formatArea(area.max)}` },
    figures.priceFrom != null && { key: 'price', label: t('story.figures.priceFrom', 'Prices from'), value: formatPrice(figures.priceFrom, currency) },
    figures.pricePerSqmFrom != null && {
      key: 'sqm',
      label: t('story.details.pricePerSqm', 'Price per m² from'),
      value: formatPrice(figures.pricePerSqmFrom, currency),
    },
    !!address && { key: 'address', label: t('story.details.address', 'Address'), value: address },
    !!development.builder?.name && { key: 'builder', label: t('story.details.developer', 'Developer'), value: development.builder.name },
    !!website && {
      key: 'website',
      label: t('wizard.website', 'Website'),
      value: (
        <a href={externalHref(website)} target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-4 hover:underline">
          {siteLabel(development.website)}
        </a>
      ),
    },
  ];
  return rows.filter((r): r is DetailRow => !!r);
}
