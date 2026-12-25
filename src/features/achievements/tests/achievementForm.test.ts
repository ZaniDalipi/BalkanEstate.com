import { describe, expect, it } from 'vitest';
import {
  achievementToForm, EMPTY_ACHIEVEMENT_FORM, formToAchievementInput, fromISODate, isExpired, isValidDMY, newestFirst, toISODate,
  validateAchievementForm,
} from '../domain/achievementForm';
import { getTypeBadgeColors, getTypeIcon } from '../domain/achievementBadge';
import type { Achievement } from '../domain/achievement';

const medal = (over: Partial<Achievement>): Achievement => ({
  id: 'a', type: 'award', title: 'Top', issuingOrganization: 'Guild', dateReceived: '2022-01-01T12:00:00Z', isVerified: false,
  createdAt: '2022-01-01T12:00:00Z', ...over,
});

describe('achievement form rules', () => {
  it('converts DD/MM/YYYY to and from ISO days', () => {
    expect([fromISODate('2024-05-09'), fromISODate(''), fromISODate('2024-05')]).toEqual(['09/05/2024', '', '']);
    expect([toISODate('9/5/2024'), toISODate(''), toISODate('09/05')]).toEqual(['2024-05-09', '', '']);
  });

  it('accepts only real days between 1900 and 2100', () => {
    expect(['29/02/2024', '29/02/2023', '31/04/2024', '01/01/1899', '1/1/2024'].map(isValidDMY)).toEqual([true, false, false, false, false]);
  });

  it('checks each field in order, with its message', () => {
    expect(validateAchievementForm(EMPTY_ACHIEVEMENT_FORM)).toEqual({
      title: 'Title is required', issuingOrganization: 'Issuing organization is required', dateReceived: 'Date received is required',
    });
    const ok = { ...EMPTY_ACHIEVEMENT_FORM, title: 'Top Agent', issuingOrganization: 'Guild', dateReceived: '01/03/2023' };
    expect(validateAchievementForm(ok)).toEqual({});
    expect(validateAchievementForm({ ...ok, expiryDate: '01/03/2023' })).toEqual({ expiryDate: 'Expiry date must be after the received date' });
    expect(validateAchievementForm({ ...ok, expiryDate: '1/3/2030' })).toEqual({ expiryDate: 'Use DD/MM/YYYY format (e.g. 27/03/2030)' });
    expect(validateAchievementForm({ ...ok, documentUrl: 'www.x.test' })).toEqual({ documentUrl: 'Must be a valid URL starting with http:// or https://' });
  });

  it('fills the form from an achievement and builds what is sent', () => {
    const form = achievementToForm(medal({ description: undefined, expiryDate: '2030-02-03T00:00:00Z', documentUrl: undefined }));
    expect(form).toEqual({ type: 'award', title: 'Top', description: '', dateReceived: '01/01/2022', expiryDate: '03/02/2030', issuingOrganization: 'Guild', documentUrl: '' });
    expect(formToAchievementInput({ ...form, title: ' Top ', expiryDate: '', description: ' Nice ' })).toEqual({
      type: 'award', title: 'Top', description: 'Nice', dateReceived: new Date('2022-01-01'), expiryDate: undefined, issuingOrganization: 'Guild', documentUrl: undefined,
    });
  });

  it('sorts newest first without changing the list, and tells expired ones', () => {
    const list = [medal({ id: '1', dateReceived: '2020-01-01' }), medal({ id: '2', dateReceived: '2023-01-01' })];
    expect(newestFirst(list).map(m => m.id)).toEqual(['2', '1']);
    expect(list.map(m => m.id)).toEqual(['1', '2']);
    const now = new Date('2025-01-01');
    expect([isExpired(undefined, now), isExpired('2024-12-31', now), isExpired(new Date('2025-06-01'), now)]).toEqual([false, true, false]);
  });

  it('gives each kind its icon and colours', () => {
    expect(getTypeIcon('membership')).toBe('users');
    expect(getTypeBadgeColors('certification').ring).toBe('#3b82f6');
  });
});
