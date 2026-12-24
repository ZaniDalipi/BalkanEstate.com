/**
 * notifications: collections other modules still read directly. A tracked exception
 * (see docs/architecture/DATABASE_ARCHITECTURE.md): prefer a function in index.ts.
 */
export { default as EmailConfig } from './infrastructure/models/EmailConfig';
export { default as Notification } from './infrastructure/models/Notification';
export { default as SiteSettings } from './infrastructure/models/SiteSettings';
export { default as SystemSettings } from './infrastructure/models/SystemSettings';
