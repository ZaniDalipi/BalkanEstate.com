import { describe, expect, it } from 'vitest';
import { senderIdOf, userChangeFor } from '@/src/app/providers/app-state/realtimeEvents';
import type { Message } from '@/src/shared/types/models';

const msg = (senderId: unknown) => ({ id: 'm', senderId, timestamp: 0, isRead: false }) as unknown as Message;

describe('senderIdOf', () => {
  it('reads a plain id or a populated user', () => {
    expect(senderIdOf(msg('u1'))).toBe('u1');
    expect(senderIdOf(msg({ _id: 'u2', id: 'x' }))).toBe('u2');
    expect(senderIdOf(msg({ id: 'u3' }))).toBe('u3');
    expect(senderIdOf(msg(null))).toBeNull();
  });
});

describe('userChangeFor', () => {
  it('takes the agency on joining', () => {
    expect(userChangeFor({ type: 'agency-joined', user: { agencyId: 'a1', agencyName: 'Acme' } }))
      .toEqual({ agencyId: 'a1', agencyName: 'Acme' });
  });

  it('drops the agency on leaving, with the new plan when sent', () => {
    expect(userChangeFor({ type: 'agency-left', user: {} })).toEqual({ agencyId: null, agencyName: 'Independent Agent' });
    const subscription = { plan: 'free' } as never;
    expect(userChangeFor({ type: 'agency-left', user: {}, subscription })).toMatchObject({ subscription });
  });

  it('ignores other events and events without a user', () => {
    expect(userChangeFor({ type: 'agency-joined' })).toBeNull();
    expect(userChangeFor({ type: 'profile', user: {} })).toBeNull();
  });
});
