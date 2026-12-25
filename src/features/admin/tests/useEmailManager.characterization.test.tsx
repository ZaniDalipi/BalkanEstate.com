/**
 * Characterization of useEmailManager before its split: the debounced query
 * parameters, the grouping, which windows each action opens and closes, and
 * every confirmation, request and notification (text included).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import type { EmailConfig } from '@/src/features/admin/presentation/hooks/useEmailManager';

const m = vi.hoisted(() => {
  const mutation = () => ({ mutateAsync: vi.fn(), isPending: false });
  return {
    params: [] as unknown[], data: undefined as unknown, notify: vi.fn(), confirm: vi.fn(),
    update: mutation(), toggle: mutation(), reset: mutation(), resetAll: mutation(), sync: mutation(), send: mutation(), preview: mutation(),
    refetch: vi.fn(),
  };
});
vi.mock('@/src/features/admin/presentation/hooks/useEmailConfigData', () => ({
  useEmailConfigs: (p: unknown) => { m.params.push(p); return { data: m.data, isLoading: false, error: null, refetch: m.refetch, isRefetching: false }; },
  useUpdateEmailConfig: () => m.update,
  useToggleEmailStatus: () => m.toggle,
  useResetEmailConfig: () => m.reset,
  useResetAllEmailConfigs: () => m.resetAll,
  useSyncMissingEmailConfigs: () => m.sync,
  useSendTestEmail: () => m.send,
  usePreviewEmail: () => m.preview,
}));
vi.mock('@/src/shared/hooks/useNotification', () => ({ useNotification: () => ({ notify: m.notify }) }));
vi.mock('@/src/shared/hooks/useConfirmation', () => ({ useConfirmation: () => ({ confirm: m.confirm }) }));

import { useEmailManager } from '@/src/features/admin/presentation/hooks/useEmailManager';

const email = (over: Partial<EmailConfig> = {}) => ({
  key: 'welcome', name: 'Welcome', category: 'transactional', isActive: true, subject: 'Hi', preheaderText: 'pre',
  headerTitle: 'T', headerSubtitle: 'S', headerEmoji: 'E', headerGradient: 'G', bodyTemplate: 'B', ctaEnabled: true,
  ctaText: 'Go', ctaUrl: '/go', showUnsubscribe: false, footerReason: 'R', description: 'd', fromCategory: 'noreply', ...over,
}) as EmailConfig;
const fail = new Error('Server said no');

const setup = () => renderHook(() => useEmailManager());

describe('useEmailManager (characterization)', () => {
  beforeEach(() => {
    m.params.length = 0;
    m.data = undefined;
    [m.notify, m.confirm, m.refetch].forEach(f => f.mockReset());
    [m.update, m.toggle, m.reset, m.resetAll, m.sync, m.send, m.preview].forEach(x => x.mutateAsync.mockReset());
  });
  afterEach(() => vi.useRealTimers());

  it('sends the filters as query parameters, the search 400ms after typing stops', () => {
    vi.useFakeTimers();
    const { result } = setup();
    expect(m.params.at(-1)).toEqual({ category: undefined, isActive: undefined, search: undefined });
    act(() => { result.current.setSelectedCategory('alerts'); result.current.setSelectedStatus('false'); });
    act(() => result.current.setSearchQuery('wel'));
    act(() => { vi.advanceTimersByTime(399); });
    expect(m.params.at(-1)).toEqual({ category: 'alerts', isActive: 'false', search: undefined });
    act(() => { vi.advanceTimersByTime(1); });
    expect(m.params.at(-1)).toEqual({ category: 'alerts', isActive: 'false', search: 'wel' });
  });

  it('groups the templates by category and passes the counts through', () => {
    const a = email(), b = email({ key: 'b', category: 'alerts' }), c = email({ key: 'c' });
    m.data = { configs: [a, b, c], categoryStats: { transactional: 2, alerts: 1 } };
    const { result } = setup();
    expect(result.current.filteredEmails).toEqual([a, b, c]);
    expect(result.current.groupedEmails).toEqual({ transactional: [a, c], alerts: [b] });
    expect(result.current.categoryStats).toEqual({ transactional: 2, alerts: 1 });
    m.data = undefined;
    const empty = setup();
    expect([empty.result.current.filteredEmails, empty.result.current.groupedEmails, empty.result.current.categoryStats]).toEqual([[], {}, {}]);
  });

  it('edit opens with the editable fields; save sends them and closes, or reports the failure', async () => {
    const { result } = setup();
    await act(() => result.current.handleSaveEdit());
    expect(m.update.mutateAsync).not.toHaveBeenCalled();
    act(() => { result.current.setIsTestModalOpen(true); result.current.setIsPreviewModalOpen(true); });
    act(() => result.current.handleOpenEdit(email()));
    expect(result.current.editForm).toEqual({
      subject: 'Hi', preheaderText: 'pre', headerTitle: 'T', headerSubtitle: 'S', headerEmoji: 'E', headerGradient: 'G',
      bodyTemplate: 'B', ctaEnabled: true, ctaText: 'Go', ctaUrl: '/go', showUnsubscribe: false, footerReason: 'R',
    });
    expect([result.current.isEditModalOpen, result.current.isTestModalOpen, result.current.isPreviewModalOpen]).toEqual([true, false, false]);
    m.update.mutateAsync.mockRejectedValueOnce(fail);
    await act(() => result.current.handleSaveEdit());
    expect(m.notify).toHaveBeenLastCalledWith({ title: 'Error', message: 'Server said no', type: 'error' });
    expect(result.current.isEditModalOpen).toBe(true);
    m.update.mutateAsync.mockResolvedValueOnce({});
    await act(() => result.current.handleSaveEdit());
    expect(m.update.mutateAsync).toHaveBeenLastCalledWith({ key: 'welcome', data: result.current.editForm });
    expect(m.notify).toHaveBeenLastCalledWith({ title: 'Success', message: 'Email configuration updated successfully', type: 'success' });
    expect([result.current.isEditModalOpen, result.current.selectedEmail]).toEqual([false, null]);
  });

  it('toggling asks first, with wording for each direction', async () => {
    const { result } = setup();
    m.confirm.mockResolvedValueOnce(false);
    await act(() => result.current.handleToggleStatus(email()));
    expect(m.confirm).toHaveBeenLastCalledWith({
      title: 'Disable Email', confirmLabel: 'Disable', type: 'danger',
      message: 'Are you sure you want to disable "Welcome"? This will prevent the system from sending this type of email.',
    });
    expect(m.toggle.mutateAsync).not.toHaveBeenCalled();
    m.confirm.mockResolvedValue(true);
    m.toggle.mutateAsync.mockResolvedValueOnce({});
    await act(() => result.current.handleToggleStatus(email({ isActive: false })));
    expect(m.confirm).toHaveBeenLastCalledWith({
      title: 'Enable Email', confirmLabel: 'Enable', type: 'info',
      message: 'Are you sure you want to enable "Welcome"? This will allow the system to send this type of email.',
    });
    expect(m.toggle.mutateAsync).toHaveBeenLastCalledWith('welcome');
    expect(m.notify).toHaveBeenLastCalledWith({ title: 'Success', message: 'Email enabled successfully', type: 'success' });
    m.toggle.mutateAsync.mockRejectedValueOnce(new Error(''));
    await act(() => result.current.handleToggleStatus(email()));
    expect(m.notify).toHaveBeenLastCalledWith({ title: 'Error', message: 'Failed to disable email', type: 'error' });
  });

  it('reset and reset-all ask first, then report', async () => {
    const { result } = setup();
    m.confirm.mockResolvedValueOnce(false);
    await act(() => result.current.handleReset(email()));
    expect(m.reset.mutateAsync).not.toHaveBeenCalled();
    expect(m.confirm).toHaveBeenLastCalledWith({
      title: 'Reset to Default', confirmLabel: 'Reset', type: 'danger',
      message: 'Are you sure you want to reset "Welcome" to its default configuration? This will overwrite any customizations you\'ve made.',
    });
    m.confirm.mockResolvedValue(true);
    m.reset.mutateAsync.mockResolvedValueOnce({}).mockRejectedValueOnce(fail);
    await act(() => result.current.handleReset(email()));
    expect(m.notify).toHaveBeenLastCalledWith({ title: 'Success', message: 'Email reset to default successfully', type: 'success' });
    await act(() => result.current.handleReset(email()));
    expect(m.notify).toHaveBeenLastCalledWith({ title: 'Error', message: 'Server said no', type: 'error' });
    m.resetAll.mutateAsync.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error(''));
    await act(() => result.current.handleResetAll());
    expect(m.confirm).toHaveBeenLastCalledWith({
      title: 'Reset All Emails', confirmLabel: 'Reset All', type: 'danger',
      message: 'Are you sure you want to reset ALL email configurations to their defaults? This will overwrite any customizations you\'ve made to any emails.',
    });
    expect(m.notify).toHaveBeenLastCalledWith({ title: 'Success', message: 'All emails reset to defaults successfully', type: 'success' });
    await act(() => result.current.handleResetAll());
    expect(m.notify).toHaveBeenLastCalledWith({ title: 'Error', message: 'Failed to reset emails', type: 'error' });
  });

  it('sync reports what it added', async () => {
    const { result } = setup();
    m.sync.mutateAsync.mockResolvedValueOnce({ added: 2, total: 30 }).mockResolvedValueOnce({ added: 0, total: 30 }).mockRejectedValueOnce(new Error(''));
    await act(() => result.current.handleSyncMissing());
    expect(m.notify).toHaveBeenLastCalledWith({ title: 'Success', message: 'Added 2 missing template(s). Total: 30', type: 'success' });
    await act(() => result.current.handleSyncMissing());
    expect(m.notify).toHaveBeenLastCalledWith({ title: 'Success', message: 'All 30 email templates are already loaded.', type: 'success' });
    await act(() => result.current.handleSyncMissing());
    expect(m.notify).toHaveBeenLastCalledWith({ title: 'Error', message: 'Failed to sync email templates', type: 'error' });
  });

  it('preview opens with the rendered email, or reports the failure', async () => {
    const { result } = setup();
    act(() => { result.current.setIsEditModalOpen(true); result.current.setIsTestModalOpen(true); });
    m.preview.mutateAsync.mockRejectedValueOnce(new Error('')).mockResolvedValueOnce({ html: '<p>x</p>', subject: 'Hello' });
    await act(() => result.current.handlePreview(email()));
    expect(m.notify).toHaveBeenLastCalledWith({ title: 'Error', message: 'Failed to generate preview', type: 'error' });
    expect([result.current.isEditModalOpen, result.current.isTestModalOpen, result.current.isPreviewModalOpen]).toEqual([false, false, false]);
    await act(() => result.current.handlePreview(email()));
    expect(m.preview.mutateAsync).toHaveBeenLastCalledWith({ key: 'welcome' });
    expect([result.current.previewHtml, result.current.previewSubject, result.current.isPreviewModalOpen]).toEqual(['<p>x</p>', 'Hello', true]);
    expect(result.current.selectedEmail?.key).toBe('welcome');
  });

  it('the test window starts empty; sending needs an address and closes on success', async () => {
    const { result } = setup();
    act(() => { result.current.setTestEmail('old@example.test'); result.current.setIsEditModalOpen(true); });
    act(() => result.current.handleOpenTestModal(email()));
    expect([result.current.testEmail, result.current.isTestModalOpen, result.current.isEditModalOpen]).toEqual(['', true, false]);
    await act(() => result.current.handleSendTest());
    expect(m.send.mutateAsync).not.toHaveBeenCalled();
    act(() => result.current.setTestEmail('me@example.test'));
    m.send.mutateAsync.mockRejectedValueOnce(fail).mockResolvedValueOnce({});
    await act(() => result.current.handleSendTest());
    expect(m.notify).toHaveBeenLastCalledWith({ title: 'Error', message: 'Server said no', type: 'error' });
    await act(() => result.current.handleSendTest());
    expect(m.send.mutateAsync).toHaveBeenLastCalledWith({ key: 'welcome', testEmail: 'me@example.test' });
    expect(m.notify).toHaveBeenLastCalledWith({ title: 'Success', message: 'Test email sent to me@example.test', type: 'success' });
    expect([result.current.isTestModalOpen, result.current.selectedEmail]).toEqual([false, null]);
  });
});
