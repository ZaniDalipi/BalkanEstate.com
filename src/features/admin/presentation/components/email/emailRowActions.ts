import type { useEmailManager } from '../../hooks/useEmailManager';

/** What a template row needs: its actions and whether they are busy. */
export type EmailRowActions = Pick<ReturnType<typeof useEmailManager>, 'handlePreview' | 'previewMutation' | 'handleOpenTestModal' | 'handleOpenEdit' | 'handleToggleStatus' | 'toggleMutation' | 'handleReset' | 'resetMutation'>;
