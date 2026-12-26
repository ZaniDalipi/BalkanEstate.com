import type { TFunction } from 'i18next';

/**
 * The buttons counted for the admin's heatmap. Give one of these names to a
 * button with `data-track`; the click is noticed by `useVisitorEvents`.
 */
export const TRACKED_BUTTONS = {
  message_seller: 'Message the seller',
  email_seller: 'Email the seller',
  call_seller: 'Call the seller',
  schedule_viewing: 'Request a viewing',
  save_listing: 'Save a listing',
  share_listing: 'Share a listing',
  ask_agent: 'Contact an agent',
  visit_agency: 'Visit the agency',
} as const;

export type TrackedButton = keyof typeof TRACKED_BUTTONS;

const isTracked = (name: string): name is TrackedButton => Object.prototype.hasOwnProperty.call(TRACKED_BUTTONS, name);

/** What a counted button is called for the admin. */
export const trackedButtonName = (t: TFunction, name: string): string =>
  isTracked(name) ? t(`admin:heatmap.buttons.${name}`, TRACKED_BUTTONS[name]) : name;
