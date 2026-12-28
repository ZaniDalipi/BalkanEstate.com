import { useTranslation } from 'react-i18next';
import type { DevelopmentBuilding, DevelopmentEntrance, Hotspot, PublicUnit } from '../../../types';
import { useEntranceKindLabel } from '../../shared/entranceKind';
import { formatArea, formatPrice } from '../../../utils/format';
import type { Fact } from './RegionCardFacts';
import { companionsOf, isExtraUnit } from '../../../utils/unitCompanions';
import { hasTour } from '../../../virtual-tour/domain/tourRooms';

/** Per-building figures for the building card (computed once per explorer). */
export interface BuildingFacts {
  units: number;
  available: number;
  floors: number;
  /** Homes with a 360° virtual tour. */
  withTour: number;
  priceFrom?: number;
  currency?: string;
}

export interface RegionCardContent {
  unit?: PublicUnit;
  /** Units sold together with `unit` (its parking spot, or its apartment). */
  companions?: { comesWith: PublicUnit[]; soldWith: PublicUnit[] };
  title?: string;
  facts?: Fact[];
  actionLabel?: string;
  imageUrl?: string;
  /** e.g. "For sale" / "Sold" */
  badge?: string;
}

/** What the hover card shows for each kind of region. */
export function useRegionCard(
  unitsById: Map<string, PublicUnit>,
  buildingsById: Map<string, DevelopmentBuilding> | undefined,
  buildingFacts: Map<string, BuildingFacts> | undefined,
  entrancesById?: Map<string, DevelopmentEntrance>
) {
  const { t } = useTranslation('developments');
  const kindLabel = useEntranceKindLabel();

  const tourFact = (n: number): Fact => ({ label: t('explorer.tour.label', '360° tour'), value: t('explorer.tour.homes', { n, defaultValue: 'Homes: {{n}}' }) });

  return (h: Hotspot): RegionCardContent => {
    if (h.linkType === 'unit') {
      const unit = unitsById.get(h.linkId);
      return {
        unit,
        companions: unit ? companionsOf(unit, unitsById) : undefined,
        title: unit ? undefined : h.label,
        actionLabel: unit && isExtraUnit(unit.unitType) ? t('companions.viewDetails', 'View details') : t('explorer.card.viewApartment', 'View apartment'),
      };
    }
    if (h.linkType === 'building') {
      const b = buildingsById?.get(h.linkId);
      const f = buildingFacts?.get(h.linkId);
      const facts: Fact[] = [];
      if (f) {
        facts.push({
          label: t('explorer.card.available', 'Available'),
          value: t('explorer.availableOfTotal', { available: f.available, total: f.units, defaultValue: '{{available}} of {{total}} available' }),
        });
        if (f.floors > 0) facts.push({ label: t('explorer.card.floors', 'Floors'), value: String(f.floors) });
        if (f.priceFrom) facts.push({ label: t('explorer.card.priceFrom', 'Prices from'), value: formatPrice(f.priceFrom, f.currency) });
        if (f.withTour > 0) facts.push(tourFact(f.withTour));
      }
      return {
        title: b?.name || h.label || t('scene.linkTypes.building', 'Building'),
        facts,
        actionLabel: t('explorer.card.exploreBuilding', 'Explore building'),
      };
    }
    if (h.linkType === 'floor') {
      // Opening a floor: say up front how many of its homes can be toured in 360°.
      const withTour = [...unitsById.values()].filter((u) => u.floorId === h.linkId && hasTour(u)).length;
      return {
        title: h.label || t('scene.linkTypes.floor', 'Floor'),
        facts: withTour > 0 ? [tourFact(withTour)] : undefined,
        actionLabel: t('explorer.card.exploreFloor', 'Explore floor'),
      };
    }
    if (h.linkType === 'listing') {
      const l = h.listing;
      const facts: Fact[] = [];
      if (l) {
        if (l.price) {
          const price = formatPrice(l.price);
          facts.push({
            label: t('explorer.card.price', 'Price'),
            value: l.listingType === 'rent' ? t('explorer.card.perMonth', { price, defaultValue: '{{price}} / month' }) : price,
          });
        }
        if (l.area) facts.push({ label: t('explorer.card.area', 'Area'), value: formatArea(l.area) });
        if (typeof l.floorNumber === 'number') {
          facts.push({
            label: t('explorer.floor', 'Floor'),
            value: l.totalFloors ? t('explorer.card.floorOf', { floor: l.floorNumber, total: l.totalFloors, defaultValue: '{{floor}} of {{total}}' }) : String(l.floorNumber),
          });
        }
        if (typeof l.beds === 'number') facts.push({ label: t('explorer.card.rooms', 'Bedrooms'), value: l.beds === 0 ? t('explorer.studio', 'Studio') : String(l.beds) });
        if (typeof l.baths === 'number') facts.push({ label: t('explorer.card.baths', 'Bathrooms'), value: String(l.baths) });
        if (l.propertyType) facts.push({ label: t('explorer.card.type', 'Type'), value: t(`explorer.unitType.${l.propertyType}`, l.propertyType.replace(/_/g, ' ')) });
        if (l.hasTour) facts.push({ label: t('explorer.tour.label', '360° tour'), value: t('explorer.tour.onListing', 'On the listing') });
      }
      const badge =
        l?.status === 'sold' ? t('availability.sold', 'Sold')
        : l?.status === 'rented' ? t('availability.rented', 'Rented')
        : l?.status === 'pending' ? t('availability.reserved', 'Reserved')
        : l?.listingType === 'rent' ? t('explorer.card.forRent', 'For rent')
        : l ? t('explorer.card.forSale', 'For sale') : undefined;
      return {
        title: h.label || l?.title || t('unit.viewListing', 'View listing'),
        facts,
        imageUrl: l?.imageUrl,
        badge,
        actionLabel: t('unit.viewListing', 'View listing'),
      };
    }
    if (h.linkType === 'entrance') {
      const e = entrancesById?.get(h.linkId);
      if (!e) return { title: h.label || t('scene.linkTypes.entrance', 'Entrance') };
      const facts: Fact[] = [];
      if (e.stats && e.stats.units > 0) {
        facts.push({
          label: t('entrance.homes', 'Homes'),
          value: t('explorer.availableOfTotal', { available: e.stats.available, total: e.stats.units, defaultValue: '{{available}} of {{total}} available' }),
        });
      }
      if (e.accessible) facts.push({ label: t('entrance.access', 'Access'), value: t('entrance.stepFree', 'Step-free') });
      if (e.note) facts.push({ label: t('entrance.noteShort', 'Note'), value: e.note });
      return {
        title: e.name,
        badge: kindLabel(e.kind),
        facts,
        // Only an entrance that serves homes has some to show.
        actionLabel: e.stats && e.stats.units > 0 ? t('entrance.showHomes', 'Show its homes') : undefined,
      };
    }
    return { title: h.label };
  };
}

/** Units, availability, floors, 360° tours and lowest public price per building. */
export const computeBuildingFacts = (units: PublicUnit[]): Map<string, BuildingFacts> => {
  const m = new Map<string, BuildingFacts & { floorIds: Set<string> }>();
  for (const u of units) {
    const f = m.get(u.buildingId) ?? { units: 0, available: 0, floors: 0, withTour: 0, floorIds: new Set<string>() };
    f.units += 1;
    if (u.availability === 'available') f.available += 1;
    if (hasTour(u)) f.withTour += 1;
    f.floorIds.add(u.floorId);
    if (!u.priceOnRequest && typeof u.price === 'number' && u.price > 0 && (f.priceFrom === undefined || u.price < f.priceFrom)) {
      f.priceFrom = u.price;
      f.currency = u.currency;
    }
    m.set(u.buildingId, f);
  }
  return new Map([...m].map(([id, { floorIds, ...f }]) => [id, { ...f, floors: floorIds.size }]));
};
