/**
 * Characterization of the calculators' slider before its split: the markup of
 * TouchSlider at rest, while dragged, lingering and settled, its focus ring,
 * and the parts of useDragSlider that src/tests/use-drag-slider.test.tsx does
 * not cover (page keys, disabled, haptics, drag callbacks, blur, context menu,
 * other buttons, lost capture, pointerrawupdate, unmount).
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';

const media = vi.hoisted(() => ({ coarse: false, reduced: false }));
vi.mock('@/src/shared/hooks/useMediaQuery', () => ({
  useCoarsePointer: () => media.coarse,
  useReducedMotion: () => media.reduced,
}));

import TouchSlider, { RISK_RAMP, TONE_BAD, TONE_GOOD, TONE_WARN } from '../presentation/components/TouchSlider';
import { useDragSlider, type UseDragSliderOptions } from '../presentation/hooks/useDragSlider';

const TRACK_WIDTH = 300;
const tone = { ...TONE_GOOD, ramp: RISK_RAMP };

beforeEach(() => {
  media.coarse = false;
  media.reduced = false;
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    x: 0, y: 0, left: 0, top: 0, right: TRACK_WIDTH, bottom: 48,
    width: TRACK_WIDTH, height: 48, toJSON: () => ({}),
  } as DOMRect);
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { cb(0); return 1; });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const Controlled: React.FC<Partial<React.ComponentProps<typeof TouchSlider>>> = (props) => {
  const [value, setValue] = React.useState(props.value ?? 40);
  return (
    <TouchSlider
      min={0}
      max={100}
      tone={tone}
      ariaLabel="Deposit"
      valueText={`${value}%`}
      bubbleLabel={`${value}%`}
      icon="€"
      ticks={[{ percent: 20, title: 'Strong' }, { percent: 140, title: 'Off the end' }]}
      id="deposit"
      className="mt-2"
      {...props}
      value={value}
      onChange={(v) => { setValue(v); props.onChange?.(v); }}
    />
  );
};

describe('TouchSlider', () => {
  it('exports the tone constants unchanged', () => {
    expect({ RISK_RAMP, TONE_BAD, TONE_WARN, TONE_GOOD }).toMatchSnapshot();
  });

  it('renders at rest, dragged, lingering and settled', () => {
    vi.useFakeTimers();
    const onDragStart = vi.fn();
    const onDragEnd = vi.fn();
    const { container } = render(<Controlled onDragStart={onDragStart} onDragEnd={onDragEnd} />);
    expect(container.innerHTML).toMatchSnapshot('rest');

    const track = screen.getByRole('slider', { name: 'Deposit' });
    act(() => { fireEvent.pointerDown(track, { pointerId: 1, clientX: 250, button: 0 }); });
    expect(onDragStart).toHaveBeenCalledTimes(1);
    expect(container.innerHTML).toMatchSnapshot('dragging');

    act(() => { fireEvent.pointerUp(track, { pointerId: 1, clientX: 250 }); });
    expect(onDragEnd).toHaveBeenCalledTimes(1);
    expect(container.innerHTML).toMatchSnapshot('lingering');

    act(() => { vi.advanceTimersByTime(699); });
    expect(container.innerHTML).toContain('scale(1.08)');
    act(() => { vi.advanceTimersByTime(1); });
    expect(container.innerHTML).toMatchSnapshot('settled');
  });

  it('is finger-sized on a coarse pointer and drops the shadow easing for reduced motion', () => {
    media.coarse = true;
    media.reduced = true;
    const { container } = render(<Controlled bubbleLabel={undefined} icon={undefined} ticks={undefined} active />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('draws the focus ring only when focus came from the keyboard', () => {
    render(<Controlled />);
    const track = screen.getByRole('slider');
    act(() => { fireEvent.focus(track); });
    expect(track.style.boxShadow).toMatch(/0 0 0 4px/);
    act(() => { fireEvent.blur(track); });
    expect(track.style.boxShadow).toBe('');

    // A press focuses the row itself (see useDragSlider): no ring for that.
    act(() => { fireEvent.pointerDown(track, { pointerId: 1, clientX: 100, button: 0 }); });
    expect(document.activeElement).toBe(track);
    expect(track.style.boxShadow).toBe('');
  });

  it('ends a drag when the row loses focus, and clears its timer on unmount', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const onDragEnd = vi.fn();
    const { unmount } = render(<Controlled onDragEnd={onDragEnd} />);
    const track = screen.getByRole('slider');
    act(() => { fireEvent.pointerDown(track, { pointerId: 1, clientX: 100, button: 0 }); });
    const beforeRelease = vi.getTimerCount();
    act(() => { fireEvent.blur(track); });
    expect(onDragEnd).toHaveBeenCalledTimes(1);
    // The release starts the 700 ms linger; unmounting clears exactly that one
    // (the test environment keeps a timer of its own from the press).
    expect(vi.getTimerCount()).toBe(beforeRelease + 1);
    unmount();
    expect(vi.getTimerCount()).toBe(beforeRelease);
  });
});

/** A bare host for the hook, so its options can be set one by one. */
const Host: React.FC<Partial<UseDragSliderOptions> & { start?: number }> = ({ start = 50, onChange, ...opts }) => {
  const [value, setValue] = React.useState(start);
  const { trackProps, isDragging } = useDragSlider({
    min: 0,
    max: 100,
    thumbSize: 20,
    ...opts,
    value,
    onChange: (v) => { setValue(v); onChange?.(v); },
  });
  return <div {...trackProps} data-testid="track" data-dragging={String(isDragging)} />;
};

describe('useDragSlider, beyond the existing tests', () => {
  it('moves a tenth of the range on Page Up / Page Down and a hundredth with no step', () => {
    const onChange = vi.fn();
    render(<Host onChange={onChange} />);
    const track = screen.getByTestId('track');
    fireEvent.keyDown(track, { key: 'PageUp' });
    expect(onChange).toHaveBeenLastCalledWith(60);
    fireEvent.keyDown(track, { key: 'PageDown' });
    expect(onChange).toHaveBeenLastCalledWith(50);
    fireEvent.keyDown(track, { key: 'ArrowDown' });
    expect(onChange).toHaveBeenLastCalledWith(49);
    fireEvent.keyDown(track, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(50);
    fireEvent.keyDown(track, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledTimes(4);

    const stepless = vi.fn();
    render(<Host onChange={stepless} step={0} start={10} max={10} min={0} />);
    fireEvent.keyDown(screen.getAllByTestId('track')[1], { key: 'ArrowRight' });
    expect(stepless).toHaveBeenLastCalledWith(10);
    fireEvent.keyDown(screen.getAllByTestId('track')[1], { key: 'ArrowLeft' });
    expect(stepless.mock.calls.at(-1)?.[0]).toBeCloseTo(9.9, 10);
  });

  it('trims float noise from small steps', () => {
    const onChange = vi.fn();
    render(<Host onChange={onChange} step={0.1} start={0.2} max={1} />);
    fireEvent.keyDown(screen.getByTestId('track'), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(0.3);
  });

  it('fires the drag callbacks around a key press and a drag', () => {
    const calls: string[] = [];
    render(
      <Host
        onChange={(v) => calls.push(`change ${v}`)}
        onDragStart={() => calls.push('start')}
        onDragEnd={() => calls.push('end')}
      />,
    );
    const track = screen.getByTestId('track');
    fireEvent.keyDown(track, { key: 'Home' });
    act(() => { fireEvent.pointerDown(track, { pointerId: 3, clientX: 250, button: 0 }); });
    act(() => { fireEvent.pointerUp(track, { pointerId: 3, clientX: 250 }); });
    expect(calls).toEqual(['start', 'change 0', 'end', 'start', 'change 86', 'end']);
  });

  it('does nothing while disabled', () => {
    const onChange = vi.fn();
    render(<Host onChange={onChange} disabled />);
    const track = screen.getByTestId('track');
    expect(track).toHaveAttribute('tabindex', '-1');
    expect(track).toHaveAttribute('aria-disabled', 'true');
    expect(track.style.cursor).toBe('default');
    fireEvent.keyDown(track, { key: 'End' });
    act(() => { fireEvent.pointerDown(track, { pointerId: 1, clientX: 250, button: 0 }); });
    expect(onChange).not.toHaveBeenCalled();
    expect(track).toHaveAttribute('data-dragging', 'false');
  });

  it('ignores presses with other buttons', () => {
    const onChange = vi.fn();
    render(<Host onChange={onChange} />);
    act(() => { fireEvent.pointerDown(screen.getByTestId('track'), { pointerId: 1, clientX: 250, button: 2 }); });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('ticks a 5 ms vibration per new value, at most every 24 ms, only while dragging', () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
    let now = 1_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    render(<Host start={0} />);
    const track = screen.getByTestId('track');
    act(() => { fireEvent.pointerDown(track, { pointerId: 1, clientX: 100, button: 0 }); });
    expect(vibrate).toHaveBeenCalledWith(5);
    now += 10;
    act(() => { fireEvent.pointerMove(track, { pointerId: 1, clientX: 150 }); });
    expect(vibrate).toHaveBeenCalledTimes(1);
    now += 24;
    act(() => { fireEvent.pointerMove(track, { pointerId: 1, clientX: 200 }); });
    expect(vibrate).toHaveBeenCalledTimes(2);
    now += 100;
    fireEvent.keyDown(track, { key: 'Home' });
    act(() => { fireEvent.pointerUp(track, { pointerId: 1, clientX: 200 }); });
    expect(vibrate).toHaveBeenCalledTimes(2);
    delete (navigator as { vibrate?: unknown }).vibrate;
  });

  it('stays silent with haptics off', () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
    render(<Host haptics={false} start={0} />);
    act(() => { fireEvent.pointerDown(screen.getByTestId('track'), { pointerId: 1, clientX: 200, button: 0 }); });
    expect(vibrate).not.toHaveBeenCalled();
    delete (navigator as { vibrate?: unknown }).vibrate;
  });

  it('keeps the context menu away only during a drag', () => {
    render(<Host />);
    const track = screen.getByTestId('track');
    expect(fireEvent.contextMenu(track)).toBe(true);
    act(() => { fireEvent.pointerDown(track, { pointerId: 1, clientX: 20, button: 0 }); });
    expect(fireEvent.contextMenu(track)).toBe(false);
  });

  it('ends the drag on blur, on lost capture and on cancel, each once', () => {
    const onDragEnd = vi.fn();
    render(<Host onDragEnd={onDragEnd} />);
    const track = screen.getByTestId('track');
    for (const end of [
      () => fireEvent.blur(track),
      () => fireEvent.lostPointerCapture(track, { pointerId: 1 }),
      () => fireEvent.pointerCancel(track, { pointerId: 1 }),
    ]) {
      act(() => { fireEvent.pointerDown(track, { pointerId: 1, clientX: 20, button: 0 }); });
      act(() => { end(); });
      act(() => { end(); });
    }
    expect(onDragEnd).toHaveBeenCalledTimes(3);
    expect(track).toHaveAttribute('data-dragging', 'false');
  });

  it('ignores moves and releases from another pointer', () => {
    const onChange = vi.fn();
    render(<Host onChange={onChange} />);
    const track = screen.getByTestId('track');
    act(() => { fireEvent.pointerDown(track, { pointerId: 1, clientX: 20, button: 0 }); });
    onChange.mockClear();
    act(() => { fireEvent.pointerMove(track, { pointerId: 2, clientX: 250 }); });
    act(() => { fireEvent.pointerUp(track, { pointerId: 2, clientX: 250 }); });
    expect(onChange).not.toHaveBeenCalled();
    expect(track).toHaveAttribute('data-dragging', 'true');
  });

  it('reads pointerrawupdate while dragging where the browser has it', () => {
    (window as unknown as Record<string, unknown>).onpointerrawupdate = null;
    const onChange = vi.fn();
    render(<Host onChange={onChange} />);
    const track = screen.getByTestId('track');
    act(() => { fireEvent.pointerDown(track, { pointerId: 1, clientX: 20, button: 0 }); });
    const raw = new Event('pointerrawupdate') as Event & { pointerId: number; clientX: number };
    Object.assign(raw, { pointerId: 1, clientX: 250 });
    act(() => { track.dispatchEvent(raw); });
    expect(onChange).toHaveBeenLastCalledWith(86);
    delete (window as unknown as Record<string, unknown>).onpointerrawupdate;
  });

  it('cancels a pending frame on unmount', () => {
    const { unmount } = render(<Host />);
    const cancel = vi.mocked(cancelAnimationFrame);
    cancel.mockClear();
    vi.stubGlobal('requestAnimationFrame', () => 7);
    const track = screen.getByTestId('track');
    act(() => { fireEvent.pointerDown(track, { pointerId: 1, clientX: 20, button: 0 }); });
    act(() => { fireEvent.pointerMove(track, { pointerId: 1, clientX: 200 }); });
    unmount();
    expect(cancel).toHaveBeenCalledWith(7);
  });
});
