import { useNotification } from '@/src/shared/hooks/useNotification';
import type { NotificationType } from '@/src/shared/components/ui/NotificationModal';

/** Shows an email-admin result, titled "Error" or "Success" unless a title is given. */
export function useEmailNotify() {
  const notification = useNotification();
  return (opts: { type?: NotificationType; message: string; title?: string }) =>
    notification.notify({ title: opts.title || (opts.type === 'error' ? 'Error' : 'Success'), message: opts.message, type: opts.type });
}
