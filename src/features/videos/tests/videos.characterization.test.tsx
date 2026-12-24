/**
 * Characterization tests for the video generator, written before the P3-B3 move
 * and kept unchanged after it: the preview request, the render request with the
 * chosen options, the ready state and the error state. Public entry only.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { VideoGenerator } from '@/src/features/videos';
import type { Property } from '@/src/shared/types/models';
import { API_URL } from '@/src/infrastructure/api/config';
import { tokenService } from '@/src/infrastructure/api/tokenService';

type Call = { url: string; method: string; body?: unknown };
let calls: Call[] = [];
let renderReply: () => Response;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const preview = {
  imageCount: 3, estimatedDuration: 9, estimatedSizeMB: 4.2,
  formats: {
    vertical: { width: 1080, height: 1920, description: 'Stories' },
    horizontal: { width: 1920, height: 1080, description: 'YouTube' },
    square: { width: 1080, height: 1080, description: 'Feed' },
  },
  backgroundStyles: { gradient: 'g', blur: 'b', dark: 'd', elegant: 'e' },
  musicStyles: { elegant: 'e', upbeat: 'u', calm: 'c', modern: 'm' },
};

const property = {
  id: 'p1', title: 'Sea view flat', imageUrl: 'https://media.example.com/p1/w1920.webp',
  images: [{ url: 'a' }, { url: 'b' }, { url: 'c' }],
} as unknown as Property;

beforeEach(() => {
  calls = [];
  tokenService.setAccessToken('token');
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:video-1'), revokeObjectURL: vi.fn() }));
  renderReply = () => new Response(new Uint8Array([1, 2, 3]), {
    status: 200,
    headers: { 'content-type': 'video/mp4', 'content-disposition': 'attachment; filename="sea-view.mp4"', 'x-video-duration': '9.4', 'x-video-width': '1080', 'x-video-height': '1920' },
  });
  vi.mocked(global.fetch).mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method || 'GET').toUpperCase();
    calls.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    const path = url.replace(API_URL, '').split('?')[0];
    if (path === '/videos/preview/p1') return json(200, preview);
    if (method === 'POST' && path === '/videos/generate/p1') return renderReply();
    return json(200, { csrfToken: 't' });
  });
});
afterEach(() => {
  tokenService.clearTokens();
  vi.unstubAllGlobals();
});

const wrap = (ui: React.ReactElement) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const textOf = (el: HTMLElement) => (el.textContent ?? '').replace(/\s+/g, ' ').trim();
const generateButton = () => screen.getAllByRole('button').find(b => /generateVideo|Generate Video/.test(textOf(b)))!;
const clickGenerate = async () => {
  await waitFor(() => expect(generateButton()).not.toBeDisabled());
  fireEvent.click(generateButton());
};

describe('video generator', () => {
  it('asks for a preview with the default options and lists them', async () => {
    const { container } = wrap(<VideoGenerator property={property} />);
    await waitFor(() => expect(calls.some(c => c.url.includes('/videos/preview/p1'))).toBe(true));
    expect(calls.find(c => c.url.includes('/videos/preview/p1'))!.url).toContain('format=vertical&duration=3');
    await waitFor(() => expect(textOf(container)).toContain('9'));
    expect(textOf(container)).toMatchSnapshot();
  });

  it('renders the video with the chosen options and offers the download', async () => {
    const onVideoGenerated = vi.fn();
    const { container } = wrap(<VideoGenerator property={property} onVideoGenerated={onVideoGenerated} />);
    await waitFor(() => expect(calls.some(c => c.url.includes('/videos/preview/p1'))).toBe(true));
    await clickGenerate();
    await waitFor(() => expect(onVideoGenerated).toHaveBeenCalled());
    const post = calls.find(c => c.method === 'POST' && c.url.endsWith('/videos/generate/p1'))!;
    expect(post.body).toMatchSnapshot('request body');
    expect(onVideoGenerated.mock.calls[0][0]).toMatchObject({ fileName: 'sea-view.mp4', duration: 9.4, width: 1080, height: 1920, objectUrl: 'blob:video-1' });
    expect(container.querySelector('video')?.getAttribute('src')).toBe('blob:video-1');
    expect(textOf(container)).toMatchSnapshot('ready');
  });

  it('shows the server error and lets the seller try again', async () => {
    renderReply = () => json(500, { message: 'Render failed' });
    wrap(<VideoGenerator property={property} />);
    await waitFor(() => expect(calls.some(c => c.url.includes('/videos/preview/p1'))).toBe(true));
    await clickGenerate();
    expect(await screen.findByText(/Render failed|Failed to generate/)).toBeInTheDocument();
  });

  it('asks for photos when the listing has none', () => {
    const { container } = wrap(<VideoGenerator property={{ ...property, images: [] } as unknown as Property} />);
    expect(textOf(container)).toMatchSnapshot();
  });
});
