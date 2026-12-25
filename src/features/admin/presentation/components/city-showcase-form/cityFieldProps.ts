import type { CityShowcaseDraft } from '../../../domain/cityShowcaseDraft';

/** The draft and a patch setter, as every section of the city form gets them. */
export interface CityFieldProps {
    draft: CityShowcaseDraft;
    set: (patch: Partial<CityShowcaseDraft>) => void;
}

export const CITY_FIELD = 'w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none';
export const CITY_LABEL = 'block text-xs font-medium text-gray-600 mb-1';
