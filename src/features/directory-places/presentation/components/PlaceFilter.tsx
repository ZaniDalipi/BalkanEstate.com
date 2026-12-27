import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { chosenPlace, EVERYWHERE, hasDirectoryPlace, readCity, withChosen, writeCity, type Directory, type DirectoryPlace } from '../../domain/directoryPlaces';
import { useDirectoryPlaces } from '../hooks/useDirectoryPlaces';

interface PlaceFilterProps {
  directory: Directory;
  place: DirectoryPlace;
  onChange: (place: DirectoryPlace) => void;
}

const SELECT =
  'select-chevron min-h-11 w-full min-w-0 truncate rounded-xl border border-gray-200 bg-gray-50 px-3 text-base sm:text-sm transition-colors focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary';
const LINK = 'min-h-11 flex-shrink-0 whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-primary hover:underline';

/** Country, then city: narrows a directory to who is there. A city can be picked without its country. */
const PlaceFilter: React.FC<PlaceFilterProps> = ({ directory, place, onChange }) => {
  const { t } = useTranslation('common');
  const id = useId();
  const { data = [], isLoading, isError, refetch } = useDirectoryPlaces(directory);
  const narrowed = hasDirectoryPlace(place);

  if (isError) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-x-2 text-sm text-red-700">
        {t('common:placeFilter.failed', 'The list of countries and cities could not be loaded.')}
        <button type="button" onClick={() => void refetch()} className={LINK}>{t('common:placeFilter.retry', 'Try again')}</button>
        {narrowed && <button type="button" onClick={() => onChange(EVERYWHERE)} className={LINK}>{t('common:placeFilter.clear', 'Show all places')}</button>}
      </div>
    );
  }
  if (isLoading) {
    return (
      <div data-testid="place-filter-skeleton" aria-hidden="true" className="grid grid-cols-1 gap-3 sm:max-w-lg sm:grid-cols-2">
        {[0, 1].map((n) => <div key={n} className="mt-6 h-11 animate-shimmer rounded-xl bg-neutral-200" />)}
      </div>
    );
  }

  const chosen = chosenPlace(place, data);
  const country = (code: string) => t(`common:countryByCode.${code}`, code);
  const countries = withChosen(data, chosen).sort((a, b) => country(a.code).localeCompare(country(b.code)));
  const cities = chosen.country ? countries.filter(({ code }) => code === chosen.country) : countries;
  const cityOptions = (choice: (typeof countries)[number]) =>
    choice.cities.map(({ name, count }) => <option key={name} value={writeCity({ country: choice.code, city: name })}>{`${name} (${count})`}</option>);
  // A city without a known country, straight from a link.
  const strayCity = chosen.city && !chosen.country;

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-3">
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:w-full sm:grid-cols-2 sm:max-w-lg">
        <div className="min-w-0">
          <label htmlFor={`${id}-country`} className="mb-1 block text-sm font-medium text-gray-700">{t('common:placeFilter.country', 'Country')}</label>
          <select id={`${id}-country`} className={SELECT} value={chosen.country} onChange={(e) => onChange({ country: e.target.value, city: '' })}>
            <option value="">{t('common:placeFilter.allCountries', 'All countries')}</option>
            {countries.map(({ code, count }) => <option key={code} value={code}>{`${country(code)} (${count})`}</option>)}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor={`${id}-city`} className="mb-1 block text-sm font-medium text-gray-700">{t('common:placeFilter.city', 'City')}</label>
          <select id={`${id}-city`} className={SELECT} value={writeCity(chosen)} onChange={(e) => onChange(readCity(e.target.value, chosen.country))}>
            <option value="">{t('common:placeFilter.allCities', 'All cities')}</option>
            {strayCity && <option value={writeCity(chosen)}>{chosen.city}</option>}
            {chosen.country ? cities.flatMap(cityOptions) : cities.map((choice) => <optgroup key={choice.code} label={country(choice.code)}>{cityOptions(choice)}</optgroup>)}
          </select>
        </div>
      </div>
      {narrowed && (
        <button type="button" onClick={() => onChange(EVERYWHERE)} className={`${LINK} self-start sm:self-auto`}>
          {t('common:placeFilter.clear', 'Show all places')}
        </button>
      )}
    </div>
  );
};

export default PlaceFilter;
