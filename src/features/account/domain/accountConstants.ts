/** Where the office map opens before an agent has set a pin. */
export const BALKAN_CENTRE = { lat: 42.0, lng: 21.0 };

/** Languages an agent can say they speak, commonest in the region first. */
export const BALKAN_LANGUAGES = [
  'English', 'Serbian', 'Croatian', 'Slovenian', 'Bosnian', 'Macedonian',
  'Albanian', 'Montenegrin', 'Bulgarian', 'Romanian', 'Greek', 'Turkish',
  'Hungarian', 'German', 'Italian', 'French', 'Russian', 'Spanish',
];

/** Avatar photos: images only (HEIC is converted first), at most 5 MB. */
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;

/** The notification types that make up the viewing-requests badge. */
export const VIEWING_NOTIFICATION_TYPES = ['new_viewing', 'viewing_approved', 'viewing_declined'];

/** How long "Saved" stays on the save button. */
export const SAVED_FLASH_MS = 2000;
