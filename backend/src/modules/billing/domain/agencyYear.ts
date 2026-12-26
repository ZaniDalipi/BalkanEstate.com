/** The first year of an agency is free, once per account: deleting the agency does not start it again. */

/** The plan an agency's owner has. */
export const AGENCY_PLAN_ID = 'agency_yearly';

export const AGENCY_YEAR_DAYS = 365;

export const agencyYearEnd = (startedAt: Date): Date => new Date(startedAt.getTime() + AGENCY_YEAR_DAYS * 86_400_000);

/** Whether an agency's own plan runs now; only then it passes a plan on to its members. */
export const agencyPlanRuns = (
  agency: { subscription?: { status?: string; expiresAt?: Date } } | null | undefined, now = new Date(),
): boolean => {
  const { status, expiresAt } = agency?.subscription ?? {};
  return (status === 'active' || status === 'trial') && !!expiresAt && new Date(expiresAt) > now;
};
