import { describe, it, expect, vi, beforeEach } from 'vitest';
import React, { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ResidenceExplorer } from './ResidenceExplorer';
import { EMPTY_CRITERIA } from '../../../../domain/unitFilters';
import type { ExplorerNav } from '../../../hooks/useExplorerUrlState';
import type { DevelopmentBuilding, DevelopmentFloor, PublicSceneView, PublicUnit } from '../../../../domain/types';

vi.mock('react-i18next', async () => (await import('./__tests__/i18nMock')).default);
const views = vi.hoisted(() => ({
  byTarget: {} as Record<string, PublicSceneView[]>,
  /** One-off answers, used before byTarget: a list of views or a failure. */
  queue: {} as Record<string, Array<PublicSceneView[] | Error>>,
}));
vi.mock('../../../../data/developmentsApi', () => ({
  getPublicViews: (_slug: string, type: string, id?: string) => {
    const key = `${type}:${id ?? ''}`;
    const next = views.queue[key]?.shift();
    if (next instanceof Error) return Promise.reject(next);
    return Promise.resolve({ views: next ?? views.byTarget[key] ?? [] });
  },
}));
vi.mock('@/src/app/router/navigation', () => ({ navigate: vi.fn() }));

const view = (key: string, hotspots: PublicSceneView['hotspots']): PublicSceneView => ({
  viewKey: key, viewName: `View ${key}`, viewDirection: 'front', sortOrder: 0,
  imageUrl: 'https://media.test/a.jpg', imageWidth: 1600, imageHeight: 900, hotspots,
});
const tri = [[0.1, 0.1], [0.4, 0.1], [0.4, 0.4]];
const buildings = [
  { id: 'b1', name: 'B1', order: 0, stats: { units: 2, available: 1 } },
  { id: 'b2', name: 'B2', order: 1, stats: { units: 3, available: 3 } },
] as DevelopmentBuilding[];
const units = [{ id: 'u1', unitNumber: 'A1', unitType: 'apartment', availability: 'available', buildingId: 'b1', floorId: 'f', listingIds: [] }] as unknown as PublicUnit[];

const Harness: React.FC<{ onOpen?: (id: string) => void; immersive?: boolean; floors?: DevelopmentFloor[]; startNav?: ExplorerNav }> = ({ onOpen = () => undefined, immersive, floors = [], startNav = {} }) => {
  const [nav, setNav] = useState<ExplorerNav>(startNav);
  return (
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ResidenceExplorer
        slug="res" residenceName="East Gate" buildings={buildings} floors={floors} units={units}
        criteria={EMPTY_CRITERIA} onCriteriaChange={() => undefined} nav={nav} onNavChange={setNav}
        onOpenUnit={onOpen} fallback={<p>cover-hero</p>} header={<p>title-strip</p>}
        immersive={immersive ? { nav: <nav aria-label="Residence">residence-bar</nav>, intro: <h1>Find your home in East Gate</h1> } : undefined}
      />
    </QueryClientProvider>
  );
};

beforeEach(() => {
  views.byTarget = {};
  views.queue = {};
});

describe('ResidenceExplorer', () => {
  it('renders the fallback (no empty frame) when nothing is published', async () => {
    render(<Harness />);
    expect(await screen.findByText('cover-hero')).toBeInTheDocument();
    expect(screen.queryByTestId('explorer-canvas')).not.toBeInTheDocument();
  });

  it('opens on the first building when the residence has no views of its own', async () => {
    views.byTarget['building:b1'] = [view('east', [{ id: 'h', shape: 'polygon', points: tri, linkType: 'unit', linkId: 'u1', z: 0 }])];
    const onOpen = vi.fn();
    render(<Harness onOpen={onOpen} />);
    fireEvent.click(await screen.findByRole('button', { name: /Apt A1/ }));
    fireEvent.click(screen.getByRole('button', { name: /View apartment/ }));
    expect(onOpen).toHaveBeenCalledWith('u1');
  });

  it('drills from residence into a building, switches views with arrows and goes back', async () => {
    views.byTarget['development:'] = [view('site', [{ id: 'hb', shape: 'polygon', points: tri, linkType: 'building', linkId: 'b2', z: 0 }])];
    views.byTarget['building:b2'] = [view('front', []), view('back', [])];
    render(<Harness />);
    fireEvent.click(await screen.findByRole('button', { name: 'B2 · 3 available' }));
    expect(await screen.findByText('View front', { selector: 'span' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next view' }));
    expect(await screen.findByText('View back', { selector: 'span' })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('region', { name: 'Interactive residence explorer' }), { key: 'ArrowRight' });
    expect(await screen.findByText('View front', { selector: 'span' })).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'East Gate' })[0]);
    expect(await screen.findByRole('button', { name: 'B2 · 3 available' })).toBeInTheDocument();
  });

  it('full-screen hero: the residence bar and headline lie over the picture, which fills the stage', async () => {
    views.byTarget['development:'] = [view('site', [{ id: 'hb', shape: 'polygon', points: tri, linkType: 'building', linkId: 'b2', z: 0 }])];
    views.byTarget['building:b2'] = [view('front', []), view('back', [])];
    render(<Harness immersive />);
    const stage = await screen.findByTestId('immersive-stage');
    expect(stage).toContainElement(screen.getByRole('navigation', { name: 'Residence' }));
    expect(stage).toContainElement(screen.getByRole('heading', { name: 'Find your home in East Gate' }));
    expect(screen.queryByText('title-strip')).not.toBeInTheDocument();
    // The picture covers the stage (not a letterboxed box sized to the picture).
    expect(screen.getByTestId('explorer-canvas')).toHaveClass('absolute', 'inset-0');
    // At the residence itself the bar names it already: no one-step trail.
    expect(screen.queryByRole('navigation', { name: 'Explorer navigation' })).not.toBeInTheDocument();
    // Inside a building the trail is back, and still leads home.
    fireEvent.click(screen.getByRole('button', { name: 'B2 · 3 available' }));
    expect(await screen.findByText('View front', { selector: 'span' })).toBeInTheDocument();
    const trail = screen.getByRole('navigation', { name: 'Explorer navigation' });
    expect(screen.getByTestId('immersive-stage')).toContainElement(trail);
    fireEvent.click(screen.getAllByRole('button', { name: 'East Gate' })[0]);
    expect(await screen.findByRole('button', { name: 'B2 · 3 available' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Explorer navigation' })).not.toBeInTheDocument();
  });

  it('keeps the full-screen controls clear of the status bar and home indicator', async () => {
    views.byTarget['building:b1'] = [view('east', [])];
    render(<Harness />);
    const stage = await screen.findByRole('region', { name: 'Interactive residence explorer' });
    expect(stage).not.toHaveClass('explorer-stage-full');
    fireEvent.click(screen.getByRole('button', { name: 'Full screen' }));
    const full = screen.getByRole('region', { name: 'Interactive residence explorer' });
    expect(full).toHaveClass('explorer-stage-full');
    const bar = screen.getByRole('button', { name: 'Exit full screen' }).closest('.absolute');
    expect(bar?.className).toContain('top-[calc(var(--stage-safe-top,0px)+0.75rem)]');
  });

  it('in full screen the building and floor rows are bounded on both sides, so a long row scrolls sideways', async () => {
    views.byTarget['building:b1'] = [view('east', [])];
    const floors = [1, 2, 3].map((level) => ({ id: `f${level}`, developmentId: 'd', buildingId: 'b1', label: `Floor ${level}`, level, kind: 'residential', order: level })) as DevelopmentFloor[];
    render(<Harness floors={floors} />);
    await screen.findByRole('navigation', { name: 'Floors' });
    fireEvent.click(screen.getByRole('button', { name: 'Full screen' }));
    const row = screen.getByRole('navigation', { name: 'Floors' });
    expect(row).toHaveClass('max-w-full', 'overflow-x-auto');
    // Without a right edge the box grew with the row, which then never had to scroll (it ran off the screen).
    const box = row.parentElement?.parentElement as HTMLElement;
    expect(box.className).toContain('right-[calc(var(--stage-safe-right,0px)+0.75rem)]');
    // The box spans the width but lets taps through to the picture; the rows take them.
    expect(box).toHaveClass('pointer-events-none');
    expect(row.parentElement).toHaveClass('pointer-events-auto', 'max-w-full');
  });

  describe('a floor picture', () => {
    const floors = [
      { id: 'f', buildingId: 'b1', label: 'Ground floor', level: 0, order: 0, hasViews: true },
      { id: 'f2', buildingId: 'b1', label: 'Floor 1', level: 1, order: 1 },
    ] as DevelopmentFloor[];
    const floorView = () => view('front', [{ id: 'h', shape: 'polygon', points: tri, linkType: 'unit', linkId: 'u1', z: 0 }]);

    it('says when it could not be loaded, instead of passing it off as not posted, and tries again', async () => {
      views.queue['floor:f'] = [new Error('network')];
      views.byTarget['floor:f'] = [floorView()];
      render(<Harness floors={floors} startNav={{ building: 'b1', floor: 'f' }} />);
      fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
      await waitFor(() => expect(screen.getByRole('button', { name: /Apt A1/ })).toBeInTheDocument());
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });
});
