import type { Property } from '@/src/shared/types';

/** Country → city → homes, both levels in the order the homes come in. */
export type GroupedHomes = Record<string, Record<string, Property[]>>;

export const groupHomesByPlace = (homes: readonly Property[]): GroupedHomes =>
  homes.reduce((acc: GroupedHomes, property) => {
    const { country, city } = property;
    (acc[country] ??= {});
    (acc[country][city] ??= []).push(property);
    return acc;
  }, {});
