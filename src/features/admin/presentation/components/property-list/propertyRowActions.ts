import type { usePropertyManager } from '../../hooks/usePropertyManager';

/** What a row of the admin property list can do and how it formats its values. */
export type PropertyRowActions = Pick<ReturnType<typeof usePropertyManager>, 'handleViewProperty' | 'handleTogglePromoted' | 'handleEditProperty' | 'handleDeleteProperty' | 'formatPrice' | 'formatDate' | 'getStatusBadgeColor' | 'getPropertyTypeLabel'>;
