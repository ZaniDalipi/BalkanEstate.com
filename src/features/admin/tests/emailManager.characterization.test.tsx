/**
 * Characterization of the email-templates manager before its split: loading,
 * the load error, the grouped list with stats and busy buttons, and the empty
 * list (snapshots), plus what the header, filters, row buttons and windows call.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { EmailConfig } from '@/src/features/admin/presentation/hooks/useEmailManager';

const h = vi.hoisted(() => ({ state: {} as Record<string, unknown> }));
vi.mock('@/src/features/admin/presentation/hooks/useEmailManager', () => ({ useEmailManager: () => h.state }));
vi.mock('@/src/features/admin/presentation/components/email/EditEmailModal', () => ({
  EditEmailModal: ({ onClose, isSaving }: { onClose: () => void; isSaving: boolean }) => (
    <button type="button" onClick={onClose}>{`edit-window saving=${isSaving}`}</button>
  ),
}));
vi.mock('@/src/features/admin/presentation/components/email/PreviewEmailModal', () => ({
  PreviewEmailModal: ({ onClose, previewSubject }: { onClose: () => void; previewSubject: string }) => (
    <button type="button" onClick={onClose}>{`preview-window ${previewSubject}`}</button>
  ),
}));
vi.mock('@/src/features/admin/presentation/components/email/TestEmailModal', () => ({
  TestEmailModal: ({ onClose, isSending }: { onClose: () => void; isSending: boolean }) => (
    <button type="button" onClick={onClose}>{`test-window sending=${isSending}`}</button>
  ),
}));

import EmailManager from '@/src/features/admin/presentation/components/EmailManager';

const welcome = {
  key: 'welcome', name: 'Welcome', description: 'Sent after sign-up', category: 'transactional', fromCategory: 'noreply',
  subject: 'Welcome to Balkan Estate, we are glad you joined us today!', isActive: true, headerEmoji: '👋',
} as unknown as EmailConfig;
const digest = {
  key: 'digest', name: 'Digest', description: 'Weekly', category: 'odd', fromCategory: 'unknown', subject: 'Your week',
  isActive: false,
} as unknown as EmailConfig;

const pending = (isPending = false) => ({ isPending });
const base = () => ({
  searchQuery: 'wel', setSearchQuery: vi.fn(), selectedCategory: 'all', setSelectedCategory: vi.fn(), selectedStatus: 'all',
  setSelectedStatus: vi.fn(), selectedEmail: null as EmailConfig | null, setSelectedEmail: vi.fn(), isEditModalOpen: false,
  setIsEditModalOpen: vi.fn(), isPreviewModalOpen: false, setIsPreviewModalOpen: vi.fn(), isTestModalOpen: false,
  setIsTestModalOpen: vi.fn(), previewHtml: '', setPreviewHtml: vi.fn(), previewSubject: 'Subj', testEmail: '', setTestEmail: vi.fn(),
  editForm: {}, setEditForm: vi.fn(), isLoading: false, error: null, refetch: vi.fn(), isRefetching: false,
  updateMutation: pending(), toggleMutation: pending(), resetMutation: pending(), resetAllMutation: pending(),
  syncMissingMutation: pending(), sendTestMutation: pending(), previewMutation: pending(),
  filteredEmails: [welcome, digest], groupedEmails: { transactional: [welcome], odd: [digest] },
  categoryStats: { transactional: 1, odd: 1 }, handleOpenEdit: vi.fn(), handleSaveEdit: vi.fn(), handleToggleStatus: vi.fn(),
  handleReset: vi.fn(), handleResetAll: vi.fn(), handleSyncMissing: vi.fn(), handlePreview: vi.fn(), handleOpenTestModal: vi.fn(),
  handleSendTest: vi.fn(),
});
type State = ReturnType<typeof base>;
const s = () => h.state as unknown as State;

describe('EmailManager (characterization)', () => {
  beforeEach(() => { h.state = base(); });

  it('loading', () => {
    h.state = { ...base(), isLoading: true };
    expect(render(<EmailManager />).container.innerHTML).toMatchSnapshot();
  });

  it('the load error', () => {
    h.state = { ...base(), error: new Error('x') };
    expect(render(<EmailManager />).container.innerHTML).toMatchSnapshot();
  });

  it('the grouped list, idle', () => {
    expect(render(<EmailManager />).container.innerHTML).toMatchSnapshot();
  });

  it('the list while everything is busy', () => {
    h.state = {
      ...base(), isRefetching: true, syncMissingMutation: pending(true), resetAllMutation: pending(true),
      previewMutation: pending(true), toggleMutation: pending(true), resetMutation: pending(true),
    };
    expect(render(<EmailManager />).container.innerHTML).toMatchSnapshot();
  });

  it('the empty list', () => {
    h.state = { ...base(), filteredEmails: [], groupedEmails: {}, categoryStats: {} };
    expect(render(<EmailManager />).container.innerHTML).toMatchSnapshot();
  });

  it('header buttons, search and filters call the hook', () => {
    render(<EmailManager />);
    fireEvent.click(screen.getByText('admin:emailManager.refresh'));
    fireEvent.click(screen.getByText('admin:ui.emailManager.syncMissing'));
    fireEvent.click(screen.getByText('admin:emailManager.resetAll'));
    expect([s().refetch, s().handleSyncMissing, s().handleResetAll].map(f => f.mock.calls.length)).toEqual([1, 1, 1]);
    fireEvent.change(screen.getByDisplayValue('wel'), { target: { value: 'dig' } });
    const [category, status] = screen.getAllByRole('combobox');
    fireEvent.change(category, { target: { value: 'alerts' } });
    fireEvent.change(status, { target: { value: 'false' } });
    expect(s().setSearchQuery).toHaveBeenCalledWith('dig');
    expect(s().setSelectedCategory).toHaveBeenCalledWith('alerts');
    expect(s().setSelectedStatus).toHaveBeenCalledWith('false');
  });

  it('each row button acts on its email', () => {
    render(<EmailManager />);
    fireEvent.click(screen.getAllByTitle('admin:ui.emailManager.preview')[1]);
    fireEvent.click(screen.getAllByTitle('admin:ui.emailManager.sendTest')[0]);
    fireEvent.click(screen.getAllByTitle('admin:ui.emailManager.edit')[1]);
    fireEvent.click(screen.getByTitle('admin:ui.emailManager.disable'));
    fireEvent.click(screen.getByTitle('admin:ui.emailManager.enable'));
    fireEvent.click(screen.getAllByTitle('admin:ui.emailManager.resetToDefault')[0]);
    expect(s().handlePreview).toHaveBeenCalledWith(digest);
    expect(s().handleOpenTestModal).toHaveBeenCalledWith(welcome);
    expect(s().handleOpenEdit).toHaveBeenCalledWith(digest);
    expect(s().handleToggleStatus.mock.calls).toEqual([[welcome], [digest]]);
    expect(s().handleReset).toHaveBeenCalledWith(welcome);
  });

  it('the three windows open and close', () => {
    h.state = {
      ...base(), selectedEmail: welcome, isEditModalOpen: true, isPreviewModalOpen: true, isTestModalOpen: true,
      updateMutation: pending(true), sendTestMutation: pending(true),
    };
    render(<EmailManager />);
    fireEvent.click(screen.getByText('edit-window saving=true'));
    expect(s().setIsEditModalOpen).toHaveBeenCalledWith(false);
    fireEvent.click(screen.getByText('preview-window Subj'));
    expect(s().setIsPreviewModalOpen).toHaveBeenCalledWith(false);
    expect(s().setPreviewHtml).toHaveBeenCalledWith('');
    fireEvent.click(screen.getByText('test-window sending=true'));
    expect(s().setIsTestModalOpen).toHaveBeenCalledWith(false);
    expect(s().setSelectedEmail.mock.calls).toEqual([[null], [null]]);
  });
});
