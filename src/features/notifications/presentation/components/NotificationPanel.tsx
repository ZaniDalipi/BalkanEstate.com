import React from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, X, CheckCheck } from 'lucide-react';
import type { AppNotification } from '../../domain/notification';
import NotificationItem from './NotificationItem';

interface Props {
  notifications: AppNotification[];
  unreadCount: number;
  loading: boolean;
  onOpen: (notification: AppNotification) => void;
  onMarkAllRead: () => void;
  onClose: () => void;
}

/** The open list: header with "mark all read", the notifications, and a footer. */
const NotificationPanel: React.FC<Props> = ({ notifications, unreadCount, loading, onOpen, onMarkAllRead, onClose }) => {
  const { t } = useTranslation('common');
  return (
    <div className="fixed sm:absolute inset-x-2 sm:inset-x-auto top-[calc(env(safe-area-inset-top)+3.75rem)] sm:top-auto sm:right-0 sm:mt-2 sm:w-96 bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl shadow-black/10 border border-white/30 z-[999] max-h-[75vh] sm:max-h-[70vh] flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/20 bg-white/50">
        <h3 className="font-semibold text-gray-900">
          {t('common:notifications', 'Notifications')}
        </h3>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              onClick={onMarkAllRead}
              className="text-xs text-primary hover:text-primary-dark flex items-center gap-1"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              {t('common:markAllRead', 'Mark all read')}
            </button>
          )}
          <button
            onClick={onClose}
            aria-label={t('common:close', 'Close')}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center -mr-2 hover:bg-white/50 rounded-lg transition-colors"
          >
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <div className="overflow-y-auto flex-1">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-gray-500">
            <Bell className="w-10 h-10 mb-2 opacity-30" />
            <p className="text-sm">{t('common:noNotifications', 'No notifications yet')}</p>
          </div>
        ) : (
          notifications.map(notification => (
            <NotificationItem key={notification._id} notification={notification} onOpen={onOpen} />
          ))
        )}
      </div>

      {/* Footer */}
      {notifications.length > 0 && (
        <div className="px-4 py-2 border-t border-white/20 bg-white/50">
          <button
            onClick={onClose}
            className="text-sm text-primary hover:text-primary-dark w-full text-center"
          >
            {t('common:viewAll', 'View all notifications')}
          </button>
        </div>
      )}
    </div>
  );
};

export default NotificationPanel;
