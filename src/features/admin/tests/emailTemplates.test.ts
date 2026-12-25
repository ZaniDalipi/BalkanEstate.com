import { describe, expect, it } from 'vitest';
import { emailEditForm, groupEmailsByCategory, syncResultMessage, toggleConfirmation } from '@/src/features/admin/domain/emailTemplates';

describe('email template rules', () => {
  it('groups by category in arrival order', () => {
    const a = { k: 1, category: 'x' }, b = { k: 2, category: 'y' }, c = { k: 3, category: 'x' };
    expect(groupEmailsByCategory([a, b, c])).toEqual({ x: [a, c], y: [b] });
    expect(groupEmailsByCategory([])).toEqual({});
  });

  it('keeps only the editable fields', () => {
    const form = emailEditForm({ subject: 's', headerTitle: 'h', bodyTemplate: 'b', ctaEnabled: false, showUnsubscribe: true, extra: 1 } as Parameters<typeof emailEditForm>[0]);
    expect(Object.keys(form)).toHaveLength(12);
    expect(form).toMatchObject({ subject: 's', headerTitle: 'h', bodyTemplate: 'b', ctaEnabled: false, showUnsubscribe: true });
    expect(form).not.toHaveProperty('extra');
  });

  it('words the toggle for each direction', () => {
    expect(toggleConfirmation({ isActive: true, name: 'A' })).toMatchObject({ action: 'disable', options: { title: 'Disable Email', type: 'danger' } });
    expect(toggleConfirmation({ isActive: false, name: 'A' })).toMatchObject({ action: 'enable', options: { confirmLabel: 'Enable', type: 'info' } });
  });

  it('reports a sync', () => {
    expect(syncResultMessage({ added: 1, total: 3 })).toBe('Added 1 missing template(s). Total: 3');
    expect(syncResultMessage({ added: 0, total: 3 })).toBe('All 3 email templates are already loaded.');
  });
});
