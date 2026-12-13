import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DevelopmentCard } from './DevelopmentCard';
import type { Development } from '../../../domain/types';

const dev = (over: Partial<Development> = {}) =>
  ({ id: 'd1', slug: 'plaza', name: 'Plaza Tirana', city: 'Tirana', country: 'Albania', category: 'residential', status: 'published', stats: { buildings: 1, units: 10, available: 3 }, ...over }) as Development;

describe('DevelopmentCard', () => {
  it('shows the residence\'s lowest price when it has one', () => {
    render(<DevelopmentCard development={dev({ priceFrom: 120000 })} onOpen={vi.fn()} />);
    expect(screen.getByRole('button', { name: /Plaza Tirana/ })).toHaveTextContent('immersive.priceFrom');
  });

  it('says nothing about price when no home is priced', () => {
    render(<DevelopmentCard development={dev()} onOpen={vi.fn()} />);
    expect(screen.getByRole('button', { name: /Plaza Tirana/ })).not.toHaveTextContent('immersive.priceFrom');
  });
});
