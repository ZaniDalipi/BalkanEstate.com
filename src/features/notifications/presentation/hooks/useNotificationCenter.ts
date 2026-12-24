import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { socketService } from '@/src/infrastructure/realtime/socketService';
import { navigate } from '@/src/app/router/navigation';
import {
  accountRefreshNotice, allRead, markedRead, withPushed, type AppNotification,
} from '../../domain/notification';
import { notificationText } from '../../domain/notificationText';
import {
  fetchNotifications, fetchUnreadCount, markAllNotificationsRead, markNotificationRead,
} from '../../data/notificationApi';
import { notificationTarget } from '../notificationTarget';
import { notificationService } from '../dom/notificationService';

const POLL_MS = 5 * 60 * 1000;

/**
 * The bell's state: the unread count (on mount, every 5 minutes and when the
 * tab is shown again, never while hidden), the list (loaded when opened), live
 * pushes over the socket, and closing on an outside click or Escape. Failed
 * requests leave the shown state as it was.
 */
export function useNotificationCenter() {
  const { t, i18n } = useTranslation(['common', 'developments']);
  // The socket listener lives for the whole session: read the current language through a ref.
  const translate = useRef({ t, lang: i18n.language });
  translate.current = { t, lang: i18n.language };
  const { state, checkAuthStatus } = useAppContext();
  const { isAuthenticated } = state;

  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Refs keep the callbacks below stable across renders.
  const isAuthenticatedRef = useRef(isAuthenticated);
  isAuthenticatedRef.current = isAuthenticated;
  const checkAuthStatusRef = useRef(checkAuthStatus);
  checkAuthStatusRef.current = checkAuthStatus;

  // A raised listing limit needs fresh account data; checked once per session
  // so a refresh can't loop.
  const hasCheckedForRefresh = useRef(false);
  const checkForUserDataRefresh = useCallback(async () => {
    if (!isAuthenticatedRef.current || hasCheckedForRefresh.current) return;
    hasCheckedForRefresh.current = true;
    try {
      const notice = accountRefreshNotice(await fetchNotifications(5));
      if (notice) {
        await checkAuthStatusRef.current();
        await markNotificationRead(notice._id);
      }
    } catch {
      // Silently handle error
    }
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    if (!isAuthenticatedRef.current || document.hidden) return;
    try {
      setUnreadCount(await fetchUnreadCount());
    } catch {
      // The count stays as it was
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    if (!isAuthenticatedRef.current) return;
    setLoading(true);
    try {
      setNotifications(await fetchNotifications(20));
    } catch {
      // Silently handle error
    } finally {
      setLoading(false);
    }
  }, []);

  const markAsRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      setNotifications(prev => markedRead(prev, id));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch {
      // Silently handle error
    }
  };

  const markAllAsRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications(prev => allRead(prev));
      setUnreadCount(0);
    } catch {
      // Silently handle error
    }
  };

  /** Mark as read and go where the notification leads (see notificationTarget). */
  const openNotification = (notification: AppNotification) => {
    if (!notification.isRead) markAsRead(notification._id);
    const target = notificationTarget(notification);
    if (!target) return;
    setIsOpen(false);
    navigate(target.path, { direction: target.direction });
  };

  useEffect(() => {
    refreshUnreadCount();
    checkForUserDataRefresh();
    const interval = setInterval(refreshUnreadCount, POLL_MS);
    const onVisible = () => { if (!document.hidden) refreshUnreadCount(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refreshUnreadCount, checkForUserDataRefresh]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const unsubscribe = socketService.onNewNotification((data: AppNotification) => {
      setUnreadCount(prev => prev + 1);
      setNotifications(prev => withPushed(prev, data));
      // A browser notification when the tab is in the background and permission was given.
      if (Notification.permission === 'granted' && document.hidden) {
        const text = notificationText(data, translate.current.t, translate.current.lang);
        notificationService.showNotification(text.title, {
          body: text.message,
          tag: `notif-${data._id}`,
          requireInteraction: false,
        });
      }
    });
    return () => { unsubscribe(); };
  }, [isAuthenticated]);

  useEffect(() => {
    if (isOpen) loadNotifications();
  }, [isOpen, loadNotifications]);

  useEffect(() => {
    const onOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  return {
    isAuthenticated, isOpen, setIsOpen, notifications, unreadCount, loading, dropdownRef,
    markAllAsRead, openNotification,
  };
}
