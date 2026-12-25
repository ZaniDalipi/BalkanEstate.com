/**
 * Pure rules for the email-templates admin: grouping, the editable fields,
 * and the wording of the toggle confirmation and the sync result.
 */

/** The fields of a template an admin can edit. */
export interface EditableEmailFields {
  subject: string;
  preheaderText?: string;
  headerTitle: string;
  headerSubtitle?: string;
  headerEmoji?: string;
  headerGradient?: string;
  bodyTemplate: string;
  ctaEnabled: boolean;
  ctaText?: string;
  ctaUrl?: string;
  showUnsubscribe: boolean;
  footerReason?: string;
}

/** Templates grouped by category, in the order they arrive. */
export const groupEmailsByCategory = <E extends { category: string }>(emails: E[]): Record<string, E[]> => {
  const groups: Record<string, E[]> = {};
  emails.forEach((email) => {
    if (!groups[email.category]) {
      groups[email.category] = [];
    }
    groups[email.category].push(email);
  });
  return groups;
};

/** A template's editable fields, as the edit window starts. */
export const emailEditForm = (email: EditableEmailFields): EditableEmailFields => ({
  subject: email.subject,
  preheaderText: email.preheaderText,
  headerTitle: email.headerTitle,
  headerSubtitle: email.headerSubtitle,
  headerEmoji: email.headerEmoji,
  headerGradient: email.headerGradient,
  bodyTemplate: email.bodyTemplate,
  ctaEnabled: email.ctaEnabled,
  ctaText: email.ctaText,
  ctaUrl: email.ctaUrl,
  showUnsubscribe: email.showUnsubscribe,
  footerReason: email.footerReason,
});

/** What switching a template on or off asks, and the verb its messages use. */
export const toggleConfirmation = (email: { isActive: boolean; name: string }) => {
  const action = email.isActive ? 'disable' : 'enable';
  return {
    action,
    options: {
      title: `${email.isActive ? 'Disable' : 'Enable'} Email`,
      message: `Are you sure you want to ${action} "${email.name}"? ${
        email.isActive
          ? 'This will prevent the system from sending this type of email.'
          : 'This will allow the system to send this type of email.'
      }`,
      confirmLabel: email.isActive ? 'Disable' : 'Enable',
      type: email.isActive ? ('danger' as const) : ('info' as const),
    },
  };
};

/** The note after syncing the shipped templates into the database. */
export const syncResultMessage = (result: { added: number; total: number }): string =>
  result.added > 0
    ? `Added ${result.added} missing template(s). Total: ${result.total}`
    : `All ${result.total} email templates are already loaded.`;
