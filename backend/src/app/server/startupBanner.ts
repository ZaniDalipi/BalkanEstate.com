import { serverLogger } from '../../infrastructure/logging/logger';

/** What the logs show once the port is open. */
export const logStartupBanner = (port: string | number): void => {
  const isProd = process.env.NODE_ENV === 'production';
  serverLogger.info('');
  serverLogger.info('🚀 ============================================');
  serverLogger.info(`🚀 Server running on port ${port}`);
  serverLogger.info(`🚀 Environment: ${process.env.NODE_ENV || 'development'}`);
  serverLogger.info('🚀 ============================================');
  serverLogger.info('');
  serverLogger.info('🔒 Security Features:');
  serverLogger.info('   - Helmet security headers: Enabled');
  serverLogger.info('   - CORS: ' + (isProd ? 'Production whitelist' : 'Development (permissive)'));
  serverLogger.info('   - CSRF protection: Enabled (double-submit cookie)');
  serverLogger.info('   - Rate limiting: Enabled (general + sensitive + payment)');
  serverLogger.info('   - XSS protection: Enabled');
  serverLogger.info('   - HPP protection: Enabled');
  serverLogger.info('   - NoSQL injection protection: Enabled');
  serverLogger.info('');
  serverLogger.info('📍 Health check: http://localhost:' + port + '/health');
  serverLogger.info('📍 API base URL: http://localhost:' + port + '/api');
  serverLogger.info('📍 WebSocket URL: ws://localhost:' + port);
  serverLogger.info('');
};
