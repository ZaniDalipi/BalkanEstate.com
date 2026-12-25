/**
 * The links a listing's contact column opens: the seller's WhatsApp and
 * Viber chats, and the share menu's Facebook, X and WhatsApp links.
 */

/** The phone as wa.me takes it: without spaces, dashes or brackets (a leading + stays). */
export const whatsappNumber = (phone: string) => phone.replace(/[\s\-()]/g, '');

/** Viber's chat deep link: the number without spaces, dashes, brackets or +. */
export const viberChatUrl = (phone: string) => `viber://chat?number=${phone.replace(/[\s\-()+]/g, '')}`;

/** Where Viber's chat link falls back to when Viber is not installed. */
export const VIBER_FALLBACK_URL = 'https://www.viber.com/';

/** The share menu's links for a page and its title. */
export const listingShareLinks = (url: string, title: string) => ({
  facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
  whatsapp: `https://wa.me/?text=${encodeURIComponent(title + ' ' + url)}`,
});
