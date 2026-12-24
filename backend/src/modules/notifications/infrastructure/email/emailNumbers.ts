/**
 * Helper to format numbers with + or - prefix for changes
 */
export function formatChange(change: number): string {
  if (change > 0) return `<span style="color: #22c55e;">+${change}%</span>`;
  if (change < 0) return `<span style="color: #ef4444;">${change}%</span>`;
  return `<span style="color: #6b7280;">0%</span>`;
}

/**
 * Helper to format currency
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-EU', { style: 'currency', currency: 'EUR' }).format(amount);
}
