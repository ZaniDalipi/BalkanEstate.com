/** Room styler query keys (shapes unchanged from src/shared/query/queryKeys.ts). */
export const roomStylerKeys = {
  all: ['roomStyler'] as const,
  usage: () => [...roomStylerKeys.all, 'usage'] as const,
};
