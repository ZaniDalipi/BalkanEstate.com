/**
 * Production builds keep the console quiet: log/info/debug become no-ops,
 * warn and error stay (errors also go to Sentry). Called once from index.tsx.
 */
const isDevelopment = import.meta.env.DEV || import.meta.env.MODE === 'development';
const noop = () => {};

export const suppressConsoleLogs = () => {
  if (!isDevelopment) {
    const originalConsole = { ...console };
    console.log = noop;
    console.info = noop;
    console.debug = noop;
    // Keep warn and error for critical issues
    console.warn = originalConsole.warn;
    console.error = originalConsole.error;
  }
};
