import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { UnitGalleryGrid } from './UnitGalleryGrid';

const photos = ['a', 'b', 'c'].map((n) => ({ url: `https://cdn.test/${n}.jpg` }));
const urls = photos.map((p) => p.url);

const setup = (onReorder = vi.fn(async () => true)) => {
  render(<UnitGalleryGrid photos={photos} canReorder canRemove disabled={false} saving={false} onReorder={onReorder} onRemove={vi.fn()} />);
  const tiles = screen.getAllByRole('listitem');
  // jsdom has no layout: give the three tiles a row of 100px-wide slots.
  tiles.forEach((tile, i) => {
    tile.getBoundingClientRect = () => ({ left: i * 110, top: 0, width: 100, height: 80, right: i * 110 + 100, bottom: 80, x: i * 110, y: 0, toJSON: () => ({}) });
  });
  return { onReorder, tiles };
};

const pointer = (type: string, x: number, init: Record<string, unknown> = {}) =>
  Object.assign(new Event(type, { bubbles: true, cancelable: true }), { clientX: x, clientY: 40, pointerId: 1, pointerType: 'mouse', button: 0, ...init });

describe('UnitGalleryGrid', () => {
  it('moves a photo with its handle and the arrow keys', async () => {
    const { onReorder } = setup();
    const handles = screen.getAllByRole('button', { name: /inventory\.gallery\.move|Move photo/ });
    fireEvent.keyDown(handles[0], { key: 'ArrowRight' });
    expect(onReorder).toHaveBeenCalledWith([urls[1], urls[0], urls[2]]);
    fireEvent.keyDown(handles[0], { key: 'ArrowLeft' }); // already first: nothing
    expect(onReorder).toHaveBeenCalledTimes(1);
  });

  it('drags a photo with the mouse into a new place', async () => {
    const { onReorder, tiles } = setup();
    fireEvent.pointerDown(tiles[0], { clientX: 50, clientY: 40, pointerId: 1, pointerType: 'mouse', button: 0 });
    act(() => {
      window.dispatchEvent(pointer('pointermove', 120));
      window.dispatchEvent(pointer('pointermove', 280));
    });
    act(() => {
      window.dispatchEvent(pointer('pointerup', 280));
    });
    await waitFor(() => expect(onReorder).toHaveBeenCalledWith([urls[1], urls[2], urls[0]]));
  });

  it('puts the photo back on Esc', () => {
    const { onReorder, tiles } = setup();
    fireEvent.pointerDown(tiles[0], { clientX: 50, clientY: 40, pointerId: 1, pointerType: 'mouse', button: 0 });
    act(() => {
      window.dispatchEvent(pointer('pointermove', 280));
    });
    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' });
    });
    act(() => {
      window.dispatchEvent(pointer('pointerup', 280));
    });
    expect(onReorder).not.toHaveBeenCalled();
    const images = screen.getAllByRole('listitem').map((li) => within(li).getByRole('img').getAttribute('src'));
    expect(images[0]).toContain('a');
  });

  it('a press on the remove button never starts a drag', () => {
    const { onReorder } = setup();
    const remove = screen.getAllByRole('button', { name: /inventory\.gallery\.remove|Remove photo/ })[0];
    fireEvent.pointerDown(remove, { clientX: 50, clientY: 40, pointerId: 1, pointerType: 'mouse', button: 0 });
    act(() => {
      window.dispatchEvent(pointer('pointermove', 280));
      window.dispatchEvent(pointer('pointerup', 280));
    });
    expect(onReorder).not.toHaveBeenCalled();
  });
});
