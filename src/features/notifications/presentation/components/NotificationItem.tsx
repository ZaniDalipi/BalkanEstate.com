import React from 'react';
import { useTranslation } from 'react-i18next';
import { relativeAge, type AppNotification, type RelativeAge } from '../../domain/notification';
import { notificationText } from '../../domain/notificationText';
import { notificationTarget } from '../notificationTarget';
import { NotificationIcon } from './NotificationIcon';

interface Props {
  notification: AppNotification;
  onOpen: (notification: AppNotification) => void;
}

/** One row: icon, title (bold while unread), message, age and the action label. */
const NotificationItem: React.FC<Props> = ({ notification, onOpen }) => {
  const { t, i18n } = useTranslation(['common', 'developments']);
  const text = notificationText(notification, t, i18n.language);
  const age = (a: RelativeAge): string => {
    switch (a.unit) {
      case 'justNow': return t('common:time.justNow', 'Just now');
      case 'minutes': return t('common:time.minutesAgo', '{{count}}m ago', { count: a.count });
      case 'hours': return t('common:time.hoursAgo', '{{count}}h ago', { count: a.count });
      case 'days': return t('common:time.daysAgo', '{{count}}d ago', { count: a.count });
      default: return a.date.toLocaleDateString();
    }
  };
  return (
    <div
      className={`px-4 py-3 border-b border-white/10 hover:bg-white/40 cursor-pointer transition-colors ${
        !notification.isRead ? 'bg-primary/5' : ''
      }`}
      onClick={() => onOpen(notification)}
    >
      <div className="flex gap-3">
        <div className="flex-shrink-0 mt-0.5">
          <NotificationIcon type={notification.type} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className={`text-sm ${!notification.isRead ? 'font-semibold' : ''} text-gray-900 line-clamp-1`}>
              {text.title}
            </p>
            {!notification.isRead && (
              <span className="flex-shrink-0 w-2 h-2 bg-blue-500 rounded-full mt-1.5"></span>
            )}
          </div>
          <p className="text-xs text-gray-600 mt-0.5 line-clamp-2">
            {text.message}
          </p>
          <div className="flex items-center justify-between mt-1">
            <p className="text-xs text-gray-400">
              {age(relativeAge(notification.createdAt, new Date()))}
            </p>
            {notificationTarget(notification) !== null && notification.data?.actionLabel && (
              <span className="text-xs text-primary font-medium">
                {notification.data.actionLabel}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationItem;
