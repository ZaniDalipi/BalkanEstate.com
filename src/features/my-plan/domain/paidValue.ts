/** What a day of the plan cost, and what is used and left of the money that was really paid. Nothing paid, nothing left. */
export const paidValue = (paid: number | undefined, daysUsed: number, totalDays: number) => {
  const price = paid && paid > 0 ? paid : 0;
  const dailyRate = totalDays > 0 ? price / totalDays : 0;
  const usedValue = dailyRate * Math.min(daysUsed, totalDays);
  return { dailyRate, usedValue, remainingValue: Math.max(0, price - usedValue) };
};
