import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ShowcaseFeatureTile } from './ShowcaseFeatureTile';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (_k: string, fallback?: string) => fallback ?? _k }) }));

describe('ShowcaseFeatureTile', () => {
  it('is a straight button that opens its feature', () => {
    const open = vi.fn();
    render(<ShowcaseFeatureTile icon="mapGrid" tone="blue" title="3D Maps" description="Describe it" onOpen={open} />);
    const tile = screen.getByRole('button', { name: /3D Maps/ });
    expect(tile.className).not.toMatch(/rotate-/);
    fireEvent.click(tile);
    expect(open).toHaveBeenCalledTimes(1);
  });
});
