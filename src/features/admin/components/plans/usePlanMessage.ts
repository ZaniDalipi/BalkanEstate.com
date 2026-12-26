import { useTranslation } from 'react-i18next';
import type { PlanResult } from '../../hooks/useUserPlanForm';
import { LONGEST_YEARS, type PlanProblem } from './planForm';

/** What happened, in the admin's language; a refusal of the server says its own reason. */
export function usePlanMessage(result: PlanResult | null): string | null {
  const { t } = useTranslation('admin');
  if (!result) return null;
  if (result.ok === true) {
    return result.done === 'given'
      ? t('userPlan.given', 'Saved. The plan is active on the user’s account now.')
      : t('userPlan.taken', 'The plan has ended. The user is on Free now.');
  }
  const { problem, message } = result;
  const problems: Record<PlanProblem, string> = {
    noPlan: t('userPlan.problem.noPlan', 'Choose a plan.'),
    noExpiry: t('userPlan.problem.noExpiry', 'Choose an expiration date.'),
    expiryPassed: t('userPlan.problem.expiryPassed', 'The expiration date must be in the future.'),
    expiryBeforeStart: t('userPlan.problem.expiryBeforeStart', 'The expiration date must be after the start date.'),
    startInFuture: t('userPlan.problem.startInFuture', 'The start date cannot be in the future.'),
    tooLong: t('userPlan.problem.tooLong', { years: LONGEST_YEARS, defaultValue: 'A plan can run for at most {{years}} years.' }),
  };
  return problem ? problems[problem] : message ?? t('userPlan.failed', 'The plan could not be saved. Please try again.');
}
