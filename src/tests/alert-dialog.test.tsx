import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { AlertProvider, useAlert } from '@/context/AlertContext';

const again = vi.fn();
const Page: React.FC = () => {
  const { showError, showInfo } = useAlert();
  return (
    <button
      onClick={() => showError('Failed', 'Not saved', [
        { label: 'Try again', onClick: again, variant: 'primary' },
        { label: 'Dismiss', onClick: () => {}, variant: 'secondary' },
        { label: 'More', onClick: () => showInfo('Second', 'Next dialog') },
      ])}
    >
      open
    </button>
  );
};

const open = async (): Promise<HTMLElement> => {
  render(<AlertProvider><Page /></AlertProvider>);
  fireEvent.click(screen.getByText('open'));
  return screen.findByRole('alertdialog', { name: 'Failed' });
};

describe('A dialog with its own buttons', () => {
  it.each(['Try again', 'Dismiss'])('closes with "%s"', async (name) => {
    await open();
    fireEvent.click(screen.getByRole('button', { name }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(again).toHaveBeenCalledTimes(name === 'Try again' ? 1 : 0);
    again.mockReset();
  });

  it('lets a button open the next dialog', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(screen.getByRole('alertdialog', { name: 'Second' })).toBeTruthy();
  });

  it('closes with Esc', async () => {
    await open();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});
