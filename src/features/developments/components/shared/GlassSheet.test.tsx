import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { GlassSheet } from './GlassSheet';

vi.mock('react-i18next', async () => (await import('../public/explorer/__tests__/i18nMock')).default);

const asWidth = (desktop: boolean) =>
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: desktop, media: q, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {} }));

const mount = (open = true) => {
  const onClose = vi.fn();
  const utils = render(
    <GlassSheet open={open} onClose={onClose} title="Ask the sales team">
      <input aria-label="Name" />
    </GlassSheet>
  );
  return { onClose, ...utils };
};

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.style.overflow = '';
});

describe('GlassSheet', () => {
  it('is a labelled dialog that keeps the page behind still', () => {
    asWidth(false);
    mount();
    expect(screen.getByRole('dialog', { name: 'Ask the sales team' })).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('on phones stays clear of the status bar and the home indicator', () => {
    asWidth(false);
    mount();
    const dialog = screen.getByRole('dialog');
    expect(dialog.style.maxHeight).toContain('safe-area-inset-top');
    expect(dialog.className).toContain('rounded-t-[32px]');
    expect(dialog.lastElementChild).toHaveStyle({ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.25rem)' });
  });

  it('on wider screens is a centred card that fits the screen', () => {
    asWidth(true);
    mount();
    expect(screen.getByRole('dialog').className).toContain('dialog-fit');
  });

  it('closes from its button and with Esc', () => {
    asWidth(false);
    const { onClose } = mount();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('renders nothing while closed', () => {
    asWidth(false);
    mount(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
