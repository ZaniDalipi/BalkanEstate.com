/** Category colors for visual differentiation. */
export const categoryColors: Record<string, { bg: string; text: string; border: string }> = {
  transactional: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  marketing: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  alerts: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
  notifications: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
  reports: { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200' },
};

/** The sender each from-category stands for. */
export const fromCategoryLabels: Record<string, string> = {
  noreply: 'No Reply',
  alerts: 'Alerts',
  support: 'Support',
  inquiries: 'Inquiries',
};
