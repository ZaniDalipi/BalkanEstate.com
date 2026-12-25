import type { useInquiryManager } from '../../hooks/useInquiryManager';

/** What a row of the inbox needs: the selection, its actions and formatters. */
export type InquiryRowActions = Pick<ReturnType<typeof useInquiryManager>, 'selectedIds' | 'setSelectedIds' | 'handleViewInquiry' | 'handleDeleteInquiry' | 'formatDate' | 'getStatusBadgeColor' | 'getTypeBadgeColor'>;
