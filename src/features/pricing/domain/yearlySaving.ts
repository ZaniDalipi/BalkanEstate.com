/** What a year costs less than twelve months, in whole percent. */
export const yearlySaving = (monthlyPrice: number, yearlyPrice: number): number =>
  monthlyPrice > 0 ? Math.max(0, Math.round((1 - yearlyPrice / (monthlyPrice * 12)) * 100)) : 0;
