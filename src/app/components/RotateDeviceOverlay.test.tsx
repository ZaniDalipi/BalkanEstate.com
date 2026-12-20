import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RotateDeviceOverlay } from './RotateDeviceOverlay';

const stubViewport = (width: number, height: number, coarse: boolean) => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: width > height && height <= 500 && width >= 568 && (coarse || !query.includes('coarse')),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
};
afterEach(() => vi.unstubAllGlobals());

describe('RotateDeviceOverlay', () => {
  it('asks to turn a sideways phone upright', () => {
    stubViewport(844, 390, true);
    render(<RotateDeviceOverlay />);
    expect(screen.getByRole('dialog', { name: /rotateDevice.title|Turn your phone upright/ })).toBeInTheDocument();
  });

  it.each([
    ['an upright phone', 390, 844, true],
    ['an upright phone with its keyboard open', 390, 380, true],
    ['a short desktop window', 1200, 480, false],
    ['a tablet held sideways', 1180, 820, true],
  ])('stays out of the way on %s', (_label, width, height, coarse) => {
    stubViewport(width, height, coarse);
    render(<RotateDeviceOverlay />);
    expect(screen.queryByTestId('rotate-device-overlay')).not.toBeInTheDocument();
  });
});
