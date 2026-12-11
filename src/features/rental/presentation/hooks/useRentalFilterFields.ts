import { useTranslation } from 'react-i18next';
import type { Filters } from '@/types';
import { getCurrencySymbol } from '@/utils/currency';
import { numberOrNull, type RentalSwitchKey } from '../../domain/rentalFilterOptions';

export type RentalFilterChange = (key: keyof Filters, value: Filters[keyof Filters]) => void;

/** Shared bits of both rental filter layouts. */
export function useRentalFilterFields(filters: Filters, onFilterChange: RentalFilterChange) {
  const { t } = useTranslation(['rental']);
  return {
    filters,
    onFilterChange,
    currencySymbol: getCurrencySymbol(filters.country !== 'any' ? filters.country : ''),
    setNumber: (key: 'minPrice' | 'maxPrice' | 'beds' | 'baths', raw: string) => onFilterChange(key, numberOrNull(raw)),
    isOn: (key: RentalSwitchKey) => filters[key] === true,
    setSwitch: (key: RentalSwitchKey, on: boolean) => onFilterChange(key, on ? true : null),
    statusLabels: {
      available: t('rental:filters.statusAvailable', 'Available'),
      closed: t('rental:filters.statusRented', 'Rented'),
      all: t('rental:filters.statusBoth', 'Both'),
    },
  };
}

export type RentalFilterFields = ReturnType<typeof useRentalFilterFields>;
