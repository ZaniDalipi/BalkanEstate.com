/** Below this width the inbox shows the list or one conversation, not both. */
export const PHONE_MAX_WIDTH = 768;

export const isPhoneWidth = (width: number): boolean => width < PHONE_MAX_WIDTH;

/** The first conversation is opened by itself on wider screens when nothing is chosen. */
export const shouldAutoSelect = (
  phone: boolean, selectedId: string | null, count: number, activeId: string | null | undefined,
): boolean => !phone && !selectedId && count > 0 && !activeId;

/** The page's state before the two panes are shown. */
export type InboxState = 'signed-out' | 'empty' | 'creating' | 'panes';

export function inboxState(signedIn: boolean, count: number, activeId: string | null | undefined): InboxState {
  if (!signedIn) return 'signed-out';
  if (count === 0) return activeId ? 'creating' : 'empty';
  return 'panes';
}
