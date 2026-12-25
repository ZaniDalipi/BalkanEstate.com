import { withHttps } from '../../utils/withHttps';

/** Browsers drop tabs and line breaks inside an address, so "java<tab>script:" would still run. */
const hasControlCharacter = (value: string): boolean => [...value].some((char) => char.charCodeAt(0) < 32);

/**
 * May this be shown as a link? A page's address, with or without its https://
 * ("agency.com"), or nothing at all. Never another scheme: "javascript:" in a
 * link runs in the visitor's session.
 */
export const isWebAddress = (value: unknown): boolean => {
  if (value === undefined || value === null || value === '') return true;
  if (typeof value !== 'string' || value.length > 2000 || hasControlCharacter(value.trim())) return false;
  return value.trim() === '' || /^https?:\/\//i.test(withHttps(value));
};

/** For a Mongoose field that ends up in a link or an iframe. Only a changed value is checked, so older documents still save. */
export const webAddressRule = {
  validator: isWebAddress,
  message: ({ path }: { path: string }): string => `${path} must be a web address`,
};
