/**
 * Checks API responses against the contracts in development (`npm run dev`):
 * values outside a contract list show as console warnings. Production builds
 * drop this (the condition is false at build time, so the checker is not even
 * bundled) and tests skip it. Set VITE_CONTRACT_CHECKS=off to silence it.
 */
export function checkResponseInDevelopment(method: string, endpoint: string, data: unknown): void {
  if (import.meta.env.DEV && import.meta.env.MODE !== 'test' && import.meta.env.VITE_CONTRACT_CHECKS !== 'off') {
    void import('./reportContractProblems')
      .then(({ reportContractProblems }) => reportContractProblems(method, endpoint, data))
      .catch(() => undefined);
  }
}
