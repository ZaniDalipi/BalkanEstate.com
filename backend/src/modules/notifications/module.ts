/** notifications: HTTP and realtime entry points, for the composition root only. */
export {
  createEmailConfig,
  deleteEmailConfig,
  duplicateEmailConfig,
  getAllEmailConfigs,
  getEmailCategories,
  getEmailConfigByKey,
  previewEmail,
  previewMinimalisticTemplate,
  resetAllEmailConfigs,
  resetEmailConfig,
  sendTestEmail,
  syncMissingEmailConfigs,
  toggleEmailStatus,
  updateEmailConfig,
} from './presentation/emailConfigController';
export { default as notificationRoutes } from './presentation/notificationRoutes';
export { default as pushRoutes } from './presentation/pushRoutes';
