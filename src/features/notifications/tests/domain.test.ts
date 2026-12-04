import { describe, expect, it } from 'vitest';
import {
  accountRefreshNotice, allRead, badgeText, markedRead, relativeAge, withPushed, type AppNotification,
} from '../domain/notification';
import { failure, subscriptionBody, vapidKeyBytes } from '../domain/push';
import { allOptionalOff, withAllOptional, type EmailPreferences } from '../domain/emailPreferences';

const n = (id: string, over: Partial<AppNotification> = {}): AppNotification =>
  ({ _id: id, type: 'system', title: id, message: '', isRead: false, createdAt: '2026-01-01T00:00:00Z', ...over });

describe('notification rules', () => {
  it('finds an unread listing-limit notice', () => {
    expect(accountRefreshNotice([n('a'), n('b', { type: 'listing_limit_increased' })])?._id).toBe('b');
    expect(accountRefreshNotice([n('b', { type: 'listing_limit_increased', isRead: true })])).toBeUndefined();
  });

  it('adds a pushed notification on top once, and marks read', () => {
    const list = withPushed([n('a')], n('b'));
    expect(list.map(x => x._id)).toEqual(['b', 'a']);
    expect(withPushed(list, n('b'))).toBe(list);
    expect(markedRead(list, 'a').map(x => x.isRead)).toEqual([false, true]);
    expect(allRead(list).every(x => x.isRead)).toBe(true);
  });

  it('caps the badge and buckets the age', () => {
    expect([badgeText(3), badgeText(99), badgeText(100)]).toEqual(['3', '99', '99+']);
    const now = new Date('2026-01-10T12:00:00Z');
    const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
    expect(relativeAge(ago(30_000), now)).toEqual({ unit: 'justNow' });
    expect(relativeAge(ago(5 * 60_000), now)).toEqual({ unit: 'minutes', count: 5 });
    expect(relativeAge(ago(3 * 3_600_000), now)).toEqual({ unit: 'hours', count: 3 });
    expect(relativeAge(ago(2 * 86_400_000), now)).toEqual({ unit: 'days', count: 2 });
    expect(relativeAge(ago(8 * 86_400_000), now).unit).toBe('date');
  });
});

describe('push rules', () => {
  it('decodes a URL-safe VAPID key and rejects bad ones', () => {
    expect(Array.from(vapidKeyBytes('AQID_-8'))).toEqual([1, 2, 3, 255, 239]);
    expect(() => vapidKeyBytes('')).toThrow('Invalid VAPID key: must be a non-empty string');
    expect(() => vapidKeyBytes('!!!')).toThrow('Invalid VAPID key: failed to decode base64');
  });

  it('checks the subscription before sending it', () => {
    expect(subscriptionBody({ endpoint: 'e', keys: { p256dh: 'p', auth: 'a', extra: 'x' } })).toEqual({ endpoint: 'e', keys: { p256dh: 'p', auth: 'a' } });
    expect(() => subscriptionBody({ keys: {} })).toThrow('missing endpoint');
    expect(() => subscriptionBody({ endpoint: 'e', keys: { p256dh: 'p' } })).toThrow('missing encryption keys');
    expect(failure('X failed', new Error('boom'))).toBe('X failed: boom');
    expect(failure('X failed', 'boom')).toBe('X failed: Unknown error');
  });
});

describe('email preference rules', () => {
  const prefs: EmailPreferences = { weeklyStats: true, propertyAlerts: false, priceDrops: true, messages: true, cityMarketUpdates: true, marketing: true, transactional: true };
  it('turns every optional email off or on, never the transactional ones', () => {
    const off = withAllOptional(prefs, false);
    expect(allOptionalOff(off)).toBe(true);
    expect(off.transactional).toBe(true);
    expect(allOptionalOff(prefs)).toBe(false);
  });
});
