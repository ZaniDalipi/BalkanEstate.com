/** Which expiry date's "expiring soon" warning was dismissed, in localStorage. */
const WARNING_DISMISSED_KEY = 'sub_expiry_warning_dismissed_for';

export function hasUserDismissedWarning(expirationDate: string): boolean {
  return localStorage.getItem(WARNING_DISMISSED_KEY) === expirationDate;
}

export function markWarningDismissed(expirationDate: string): void {
  localStorage.setItem(WARNING_DISMISSED_KEY, expirationDate);
}
