import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { formatPrice } from '@/src/shared/utils/currency';
import { resolveConstruction } from '@/shared/property/construction';
import { allLand, bestValue, BEST_DIRECTION, type CellValue, type NumericRow } from '../../domain/comparison';

export interface ComparisonRow {
    label: string;
    key: keyof Property;
    bestValue?: number | null;
    format: (p: Property) => CellValue;
}

/** The rows of the comparison, labelled and formatted, with each numeric row's best value. */
export function useComparisonRows(properties: Property[]): ComparisonRow[] {
    const { t } = useTranslation(['property']);
    const best = (key: NumericRow) => bestValue(properties, key, BEST_DIRECTION[key]);
    const skipBuildingRows = allLand(properties);

    return [
        { label: t('property:comparison.price'), key: 'price', bestValue: best('price'), format: (p) => p.isNegotiable ? t('property:byNegotiation', 'By Negotiation') : formatPrice(p.price, p.country) },
        ...(skipBuildingRows ? [] : [
            { label: t('property:comparison.beds'), key: 'beds' as const, bestValue: best('beds'), format: (p: Property) => p.beds },
            { label: t('property:comparison.baths'), key: 'baths' as const, bestValue: best('baths'), format: (p: Property) => p.baths },
            { label: t('property:comparison.livingRooms'), key: 'livingRooms' as const, bestValue: best('livingRooms'), format: (p: Property) => p.livingRooms },
        ]),
        { label: t('property:comparison.area'), key: 'sqft', bestValue: best('sqft'), format: (p) => p.sqft },
        // The row compares one year per column, so an unfinished building shows
        // its handover year labelled as such instead of a year it was "built".
        // Meaningless for a plot of land, same as the rooms rows above.
        ...(skipBuildingRows ? [] : [
            { label: t('property:comparison.yearBuilt'), key: 'yearBuilt' as const, bestValue: best('yearBuilt'), format: (p: Property) => {
                const construction = resolveConstruction(p);
                if (construction.status === 'ready') return p.yearBuilt;
                return construction.expectedYear
                    ? t('property:features.completionYearShort', { year: construction.expectedYear, defaultValue: '{{year}} (expected)' })
                    : t('property:features.underConstruction', 'Under construction');
            } },
        ]),
        { label: t('property:comparison.parking'), key: 'parking', bestValue: best('parking'), format: (p) => p.parking },
        { label: t('property:comparison.specialFeatures'), key: 'specialFeatures', format: (p) => p.specialFeatures },
        { label: t('property:comparison.materials'), key: 'materials', format: (p) => p.materials },
    ];
}
