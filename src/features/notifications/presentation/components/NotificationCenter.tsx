import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { badgeText } from '../../domain/notification';
import { useNotificationCenter } from '../hooks/useNotificationCenter';
import NotificationPanel from './NotificationPanel';

/** The bell with its unread badge; opens the list (signed-in users only). */
const NotificationCenter: React.FC = () => {
  const { t } = useTranslation('common');
  const center = useNotificationCenter();
  if (!center.isAuthenticated) return null;

  return (
    <div className="relative" ref={center.dropdownRef}>
      {/* Bell Icon */}
      <button
        onClick={() => center.setIsOpen(!center.isOpen)}
        aria-expanded={center.isOpen}
        className="relative flex min-h-[44px] min-w-[44px] items-center justify-center text-neutral-600 hover:text-primary hover:bg-neutral-100 rounded-full transition-colors"
        aria-label={t('common:notifications', 'Notifications')}
      >
        <SoftIcon name="bell" className="w-6 h-6" />
        {center.unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-xs font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
            {badgeText(center.unreadCount)}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {center.isOpen && (
        <NotificationPanel
          notifications={center.notifications}
          unreadCount={center.unreadCount}
          loading={center.loading}
          onOpen={center.openNotification}
          onMarkAllRead={center.markAllAsRead}
          onClose={() => center.setIsOpen(false)}
        />
      )}
    </div>
  );
};

export default NotificationCenter;
