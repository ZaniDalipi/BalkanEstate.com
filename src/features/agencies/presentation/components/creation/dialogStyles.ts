/** The dialog's field styles: a field with an error is outlined in red. */
export const dialogInputClass = (fieldErrors: Record<string, string>, field: string): string =>
  `w-full px-4 py-3 border rounded-xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed ${
    fieldErrors[field]
      ? 'border-red-400 bg-red-50'
      : 'border-gray-200 bg-white hover:border-gray-300'
  }`;

export const DIALOG_LABEL = 'block text-xs font-semibold text-gray-700 mb-1.5 uppercase tracking-wider';
