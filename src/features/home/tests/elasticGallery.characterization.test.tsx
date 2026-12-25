/**
 * Markup characterization of the city gallery before its split (its
 * behaviour is covered in cityShowcase.test.tsx): the expanded and the
 * collapsed panels, a subtitle, a credit, a placeholder, srcSet and both
 * sizes, a broken photo, eager loading above the fold, both button
 * variants and the expanded panel's name with a default action.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { ElasticGallery, type ElasticGalleryItem } from '@/src/features/home/presentation/components/effects/elastic-gallery';

const items: ElasticGalleryItem[] = [
  { id: 'a', title: 'Tirana', subtitle: 'Albania', imageUrl: 'https://cdn.example.com/a/w800.webp', imageSrcSet: 'a-480.webp 480w, a-800.webp 800w',
    imageSizes: '60vw', imageSizesCollapsed: '15vw', placeholderUrl: 'https://cdn.example.com/a/lqip.webp', alt: 'Tirana at dusk', credit: 'Photo: A. B.' },
  { id: 'b', title: 'Kotor', imageUrl: 'https://cdn.example.com/b/w800.webp', alt: 'Kotor bay' },
  { id: 'c', title: 'Ohrid', subtitle: 'North Macedonia', imageUrl: 'https://cdn.example.com/c/w800.webp', imageSizes: '50vw', alt: 'Lake Ohrid' },
];
const actions = [
  { id: 'buy', label: 'Buy', onSelect: vi.fn() },
  { id: 'rent', label: 'Rent', onSelect: vi.fn(), variant: 'secondary' as const },
];

describe('ElasticGallery markup (characterization)', () => {
  it('lazy, no default action', () => {
    expect(render(<ElasticGallery items={items} actions={actions} label="Cities" />).container.innerHTML).toMatchSnapshot();
  });

  it('above the fold with a default action, a broken photo and a class', () => {
    const { container } = render(<ElasticGallery items={items} actions={actions} defaultActionId="buy" label="Cities" priority className="my-8" />);
    fireEvent.error(container.querySelectorAll('img')[1]);
    fireEvent.pointerEnter(container.querySelectorAll('[role="group"] > div')[2], { pointerType: 'mouse' });
    expect(container.innerHTML).toMatchSnapshot();
  });
});
