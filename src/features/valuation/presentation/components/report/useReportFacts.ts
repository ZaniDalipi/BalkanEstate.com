import { useTranslation } from 'react-i18next';
import { answersOf, valuedPlace, type Answer } from '../../../domain/valuationAnswers';
import type { ValuationV2 } from '../../../domain/valuationV2Types';
import { useFormat } from '../result/useFormat';
import { TYPE_LABELS } from '../wizard/TypeStep';
import type { Fact } from './ReportGrid';

const FIELDS: Record<Answer['field'], string> = {
  areaSqm: 'Living area', landAreaSqm: 'Plot area', bedrooms: 'Bedrooms', bathrooms: 'Bathrooms', floor: 'Floor', totalFloors: 'Floors in the building',
  yearBuilt: 'Year built', renovationYear: 'Last renovated', condition: 'Condition', hasElevator: 'Elevator', hasParking: 'Parking space',
  hasBalcony: 'Balcony or terrace', hasGarden: 'Garden', hasPool: 'Swimming pool', views: 'Views',
};
const PRECISION: Record<string, string> = { exact: 'Exact building', street: 'Street', neighbourhood: 'Neighbourhood', city: 'City only' };

const regionName = (code: string, locale: string): string => {
  try { return new Intl.DisplayNames([locale], { type: 'region' }).of(code) ?? code; } catch { return code; }
};

/** The valued property as label and answer: where it is, what it is, and everything the owner told us. */
export function useReportFacts(v: ValuationV2): Fact[] {
  const { t } = useTranslation('valuation');
  const { locale } = useFormat();
  const place = valuedPlace(v);
  const answer = (a: Answer): string => {
    switch (a.kind) {
      case 'number': return a.field === 'areaSqm' || a.field === 'landAreaSqm' ? `${a.value.toLocaleString(locale)} m²` : String(a.value);
      case 'condition': return t(`v2.conditions.${a.value}`, a.value);
      case 'yesNo': return a.value ? t('v2.common.yes', 'Yes') : t('v2.common.no', 'No');
      case 'views': return a.value.length ? a.value.map((view) => t(`v2.views.${view}`, view)).join(', ') : t('v2.views.none', 'No particular view');
    }
  };
  const facts: [string, string | undefined][] = [
    [t('v2.report.address', 'Address'), v.address],
    [t('v2.evidence.area.neighbourhood', 'Neighbourhood'), place.area],
    [t('v2.location.city', 'City or town'), place.city],
    [t('v2.location.country', 'Country'), regionName(v.countryCode, locale)],
    [t('v2.report.precision', 'Location precision'), t(`v2.precision.${v.locationPrecision}`, PRECISION[v.locationPrecision] ?? v.locationPrecision)],
    [t('v2.steps.type', 'Property type'), t(`v2.types.${v.subjectType}`, TYPE_LABELS[v.subjectType])],
    ...answersOf(v).map((a): Fact => [t(`v2.fields.${a.field}`, FIELDS[a.field]), answer(a)]),
  ];
  return facts.filter((fact): fact is Fact => Boolean(fact[1]));
}
