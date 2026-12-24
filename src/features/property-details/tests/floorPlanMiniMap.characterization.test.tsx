/**
 * Characterization test for the floor plan card in the Photos tab, written before the
 * P3-B6b split and kept unchanged after it: squares for this floor's photos only, the
 * one on screen pressed, picking a square, opening the plan, and the zoom bar.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { PropertyImage } from '@/src/shared/types/models';
import FloorPlanMiniMap from '../presentation/components/FloorPlanMiniMap';

const photos = [
  { url: 'a.jpg', floorplanSpot: { x: 10, y: 10 } },
  { url: 'b.jpg', floorplanSpot: { x: 50, y: 50, floor: 1 } },
  { url: 'c.jpg' },
  { url: 'd.jpg', floorplanSpot: { x: 80, y: 20 } },
] as PropertyImage[];

const renderCard = () => {
  const onSelect = vi.fn();
  const onExpand = vi.fn();
  render(<FloorPlanMiniMap planUrl="plan.png" label="Ground" floor={0} photos={photos} activeIndex={3} onSelect={onSelect} onExpand={onExpand} />);
  return { onSelect, onExpand };
};

describe('FloorPlanMiniMap', () => {
  it("shows a square for each of this floor's photos, the one on screen pressed", () => {
    renderCard();
    const squares = screen.getAllByRole('button', { name: 'property:floorPlan.viewer.showPhoto' });
    expect(squares).toHaveLength(2);
    expect(squares.map(s => s.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    expect(screen.getByText('Ground')).toBeInTheDocument();
  });

  it('picks a photo and opens the plan', () => {
    const { onSelect, onExpand } = renderCard();
    fireEvent.click(screen.getAllByRole('button', { name: 'property:floorPlan.viewer.showPhoto' })[0]);
    expect(onSelect).toHaveBeenCalledWith(0);
    fireEvent.click(screen.getByRole('button', { name: 'property:floorPlan.viewer.openFloorPlan' }));
    expect(onExpand).toHaveBeenCalled();
  });

  it('starts unzoomed: zoom out disabled, the slider at 100%', () => {
    renderCard();
    expect(screen.getByRole('button', { name: 'property:floorPlan.viewer.zoomOut' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'property:floorPlan.viewer.zoomIn' })).toBeEnabled();
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', '100%');
  });

  it('zooms with the keyboard on the slider, and Home resets', () => {
    renderCard();
    const slider = screen.getByRole('slider');
    fireEvent.keyDown(slider, { key: 'End' });
    expect(slider).toHaveAttribute('aria-valuetext', '400%');
    expect(screen.getByRole('button', { name: 'property:floorPlan.viewer.zoomIn' })).toBeDisabled();
    fireEvent.keyDown(slider, { key: 'Home' });
    expect(slider).toHaveAttribute('aria-valuetext', '100%');
  });
});
