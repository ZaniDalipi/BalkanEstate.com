/** The avatar dialog: build and save an avatar, the gender's choices, and closing with unsaved changes. */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AvatarCustomizer from '../presentation/avatar/AvatarCustomizer';

const open = (props: Partial<React.ComponentProps<typeof AvatarCustomizer>> = {}) => {
  const handlers = { onClose: vi.fn(), onSaveAvatar: vi.fn(), onUploadPhoto: vi.fn() };
  render(<AvatarCustomizer isOpen gender="male" {...handlers} {...props} />);
  return handlers;
};

describe('AvatarCustomizer', () => {
  it('is a labelled dialog', () => {
    open();
    expect(screen.getByRole('dialog', { name: 'account:avatar.customizeYourAvatar' })).toBeInTheDocument();
  });

  it('saves the picked options', () => {
    const { onSaveAvatar, onClose } = open();
    fireEvent.click(screen.getByRole('button', { name: 'account:avatar.skinColors.dark' }));
    expect(screen.getByRole('button', { name: 'account:avatar.skinColors.dark' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'account:avatar.saveAvatar' }));
    expect(onSaveAvatar).toHaveBeenCalledWith(expect.objectContaining({ skinColor: '614335', top: 'shortFlat' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('offers no beard for women, and long hair by default', () => {
    const { onSaveAvatar } = open({ gender: 'female' });
    expect(screen.queryByRole('button', { name: 'account:avatar.facialHair.lightBeard' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'account:avatar.saveAvatar' }));
    expect(onSaveAvatar).toHaveBeenCalledWith(expect.objectContaining({ top: 'longButNotTooLong', facialHair: '' }));
  });

  it('asks before closing with Escape, and closes on discard', () => {
    const { onClose } = open();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByText('common:ui.avatarCustomizer.discardChanges')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'common:ui.avatarCustomizer.discard' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('closes the upload tab without asking when no photo was picked; upload waits for one', () => {
    const { onClose } = open();
    fireEvent.click(screen.getByRole('tab', { name: 'account:avatar.uploadPhoto' }));
    expect(screen.getByRole('button', { name: 'account:avatar.uploadAndSave' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'common:close' }));
    expect(onClose).toHaveBeenCalled();
  });
});
