/** The featured plan card's rules: status colours and icons, dates, and how much of the period is left. */

const DAY_MS = 1000 * 60 * 60 * 24;

export const featuredStatusColor = (status: string) => {
  switch (status) {
    case 'active':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'trial':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'expired':
      return 'bg-red-100 text-red-800 border-red-200';
    case 'canceled':
      return 'bg-gray-100 text-gray-800 border-gray-200';
    default:
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
  }
};

export const featuredStatusIcon = (status: string): 'check' | 'xmark' | 'clock' => {
  switch (status) {
    case 'active':
    case 'trial':
      return 'check';
    case 'expired':
    case 'canceled':
      return 'xmark';
    default:
      return 'clock';
  }
};

/** A date as "Jun 21, 2024" (always English, as before). */
export const formatPlanDate = (date: string) => {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

/**
 * Whole days left (rounded up), the period's length in days, and the share
 * of it still left (100% at the start, 0% at the end).
 */
export function planProgress(startDate: string, currentPeriodEnd: string, now: Date = new Date()) {
  const daysRemaining = Math.ceil((new Date(currentPeriodEnd).getTime() - now.getTime()) / DAY_MS);
  const totalDays = Math.ceil((new Date(currentPeriodEnd).getTime() - new Date(startDate).getTime()) / DAY_MS);
  const progressPercentage = totalDays > 0 ? Math.max(0, Math.min(100, (daysRemaining / totalDays) * 100)) : 0;
  return { daysRemaining, totalDays, progressPercentage };
}

/** The bar's colour: green with more than a week left, yellow with more than 3 days, else red. */
export const progressBarColor = (daysRemaining: number) => {
  if (daysRemaining > 7) return 'bg-green-500';
  if (daysRemaining > 3) return 'bg-yellow-500';
  return 'bg-red-500';
};

/** The days-left text colour (the trailing space in the red class is as it was). */
export const daysLeftColor = (days: number) =>
  days <= 3 ? 'text-red-600 ' : days <= 7 ? 'text-yellow-600' : 'text-green-600';
