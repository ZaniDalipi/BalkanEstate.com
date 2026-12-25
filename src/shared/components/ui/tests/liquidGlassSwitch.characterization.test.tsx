/**
 * Characterization of the glass switch before its split: the orb and pill
 * looks at each size, widths from the label lengths and icons, the option
 * shown at once with the parent told two frames later, a repeated tap
 * ignored, the value prop followed, and a pending change dropped on unmount.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import { LiquidGlassSwitch } from '@/src/shared/components/ui/LiquidGlassSwitch';

const Icon = ({ n }: { n: string }) => <svg data-icon={n} />;
const options = [
  { value: 'list', label: 'List', icon: <Icon n="list" /> },
  { value: 'map', label: 'Map view', icon: <Icon n="map" /> },
  { value: 'split', label: 'Split' },
];

let frames: FrameRequestCallback[] = [];
const nextFrame = () => act(() => { const f = frames; frames = []; f.forEach((cb) => cb(0)); });
beforeEach(() => {
  frames = [];
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { frames.push(cb); return frames.length; });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
});
afterEach(() => vi.unstubAllGlobals());

describe('LiquidGlassSwitch (characterization)', () => {
  it.each([
    ['orb md', { variant: 'orb' as const, size: 'md' as const }],
    ['orb sm', { variant: 'orb' as const, size: 'sm' as const, className: 'mx-2' }],
    ['pill lg', { variant: 'pill' as const, size: 'lg' as const }],
  ])('%s markup', (_n, props) => {
    const { container } = render(<LiquidGlassSwitch options={options} value="map" onChange={() => {}} {...props} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('falls back to the first option for an unknown value', () => {
    const { container } = render(<LiquidGlassSwitch options={options} value="nope" onChange={() => {}} variant="pill" />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('shows the tapped option at once and tells the parent two frames later', () => {
    const onChange = vi.fn();
    const { getByRole, container } = render(<LiquidGlassSwitch options={options} value="list" onChange={onChange} />);
    fireEvent.click(getByRole('tab', { name: 'Split' }));
    expect(getByRole('tab', { name: 'Split' }).getAttribute('aria-selected')).toBe('true');
    expect(container.innerHTML).toMatchSnapshot();
    nextFrame();
    expect(onChange).not.toHaveBeenCalled();
    nextFrame();
    expect(onChange).toHaveBeenCalledWith('split');
    // A tap on what is already shown does nothing.
    fireEvent.click(getByRole('tab', { name: 'Split' }));
    expect(frames).toHaveLength(0);
  });

  it('a second tap before the parent hears replaces the first', () => {
    const onChange = vi.fn();
    const { getByRole } = render(<LiquidGlassSwitch options={options} value="list" onChange={onChange} />);
    fireEvent.click(getByRole('tab', { name: 'Split' }));
    fireEvent.click(getByRole('tab', { name: 'Map view' }));
    expect(cancelAnimationFrame).toHaveBeenCalledWith(1);
    nextFrame();
    nextFrame();
    expect(onChange.mock.calls.map((c) => c[0])).toContain('map');
  });

  it('follows the value prop and drops a pending change on unmount', () => {
    const onChange = vi.fn();
    const { getByRole, rerender, unmount } = render(<LiquidGlassSwitch options={options} value="list" onChange={onChange} />);
    rerender(<LiquidGlassSwitch options={options} value="map" onChange={onChange} />);
    expect(getByRole('tab', { name: 'Map view' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.click(getByRole('tab', { name: 'List' }));
    unmount();
    expect(cancelAnimationFrame).toHaveBeenCalled();
  });
});
