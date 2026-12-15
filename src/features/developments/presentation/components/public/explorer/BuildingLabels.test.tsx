import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import type { DevelopmentBuilding, Hotspot } from '../../../../domain/types';
import { BuildingLabels } from './BuildingLabels';
import { useOverlayPrefs } from './overlayPrefsStore';

const villa: Hotspot = {
  id: 'h1',
  linkType: 'building',
  linkId: 'b1',
  shape: 'polygon',
  points: [[0.2, 0.2], [0.4, 0.2], [0.4, 0.5]],
} as Hotspot;
const buildings = new Map([['b1', { id: 'b1', name: 'villa 5' } as DevelopmentBuilding]]);
const draw = (zoom?: number) =>
  render(<BuildingLabels hotspots={[villa]} buildingsById={buildings} zoom={zoom} onHover={vi.fn()} onLeave={vi.fn()} onSelect={vi.fn()} />);

describe('BuildingLabels', () => {
  beforeEach(() => useOverlayPrefs.setState({ showNames: true }));

  it('keeps a name its normal size on screen when the picture is zoomed in', () => {
    draw(4);
    expect(screen.getByText('villa 5').style.scale).toBe('0.25');
  });

  it('draws names at full size when not zoomed', () => {
    draw();
    expect(screen.getByText('villa 5').style.scale).toBe('1');
  });

  it('hides every name when the buyer switches names off, and brings them back', () => {
    draw();
    act(() => useOverlayPrefs.getState().toggleNames());
    expect(screen.queryByText('villa 5')).not.toBeInTheDocument();
    act(() => useOverlayPrefs.getState().toggleNames());
    expect(screen.getByText('villa 5')).toBeInTheDocument();
  });
});
