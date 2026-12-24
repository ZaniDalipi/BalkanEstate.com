import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { useNotification } from '@/src/shared/hooks/useNotification';
import { shouldOpenInNewTab } from '@/src/shared/utils/pwa';
import { navigate, localizePath } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { generatePropertySlug } from '@/src/shared/utils/slug';

/** The header's actions: open the listing, and delete the conversation after a confirmation. */
export function useConversationActions(conversationId: string, onBack?: () => void) {
  const { t } = useTranslation(['messages']);
  const { deleteConversation } = useAppContext();
  const { confirm } = useConfirmation();
  const { error } = useNotification();

  const openProperty = (property: Property) => {
    const path = paths.property(generatePropertySlug(property));
    if (shouldOpenInNewTab()) window.open(localizePath(path), '_blank', 'noopener,noreferrer');
    else navigate(path, { state: { property } });
  };

  const remove = async () => {
    const confirmed = await confirm({
      title: t('inbox.deleteTitle', 'Delete Conversation'),
      message: t('inbox.deleteConfirm'),
      confirmLabel: t('inbox.deleteButton', 'Delete'),
      cancelLabel: t('inbox.cancelButton', 'Cancel'),
      type: 'danger',
    });
    if (!confirmed) return;
    try {
      await deleteConversation(conversationId);
      onBack?.();
    } catch {
      await error(t('inbox.errorTitle', 'Error'), t('inbox.failedToDeleteConversation'));
    }
  };

  return { openProperty, remove };
}
