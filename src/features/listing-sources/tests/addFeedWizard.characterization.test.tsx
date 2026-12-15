/**
 * Characterization (P3-B7a): the add-feed wizard's detect requests per method
 * and the feed it saves. Pinned on the old code before the split.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const api = vi.hoisted(() => ({ detect: vi.fn(), create: vi.fn() }));
vi.mock('@/src/features/listing-sources/data/listingSourceApi', () => ({
  detectFeed: (...a: unknown[]) => api.detect(...a),
  createMyListingSource: (...a: unknown[]) => api.create(...a),
}));

import AddFeedWizard from '@/src/features/listing-sources/presentation/components/AddFeedWizard';

const detected = (over: Record<string, unknown> = {}) => ({
  adapterType: 'jsonApi', adapterConfig: { url: 'https://detected.example/api', inlineJson: 'x', endpoint: 'y' },
  fieldMap: { title: 'name', price: 'cost' }, sample: { name: 'Villa', cost: 100 }, ...over,
});

const setup = () => {
  const onSaved = vi.fn();
  const onCancel = vi.fn();
  render(<AddFeedWizard onSaved={onSaved} onCancel={onCancel} />);
  return { onSaved };
};
const type = (placeholder: string | RegExp, value: string) =>
  fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });
const submit = () => fireEvent.click(screen.getByRole('button', { name: /detectButton|analyzeButton/ }));
const pick = (method: string) => fireEvent.click(screen.getByText(`listingFeeds:method.${method}`).closest('button')!);
const save = () => fireEvent.click(screen.getByRole('button', { name: 'listingFeeds:saveAndEnable' }));

describe('AddFeedWizard', () => {
  beforeEach(() => {
    api.detect.mockReset().mockResolvedValue(detected());
    api.create.mockReset().mockImplementation(async (input: { name: string }) => ({ id: 'new', ...input }));
  });

  it('detects a website URL, names the feed after the host, and saves it', async () => {
    const { onSaved } = setup();
    type('https://your-agency-website.com', ' https://www.agency.example/listings ');
    submit();
    await screen.findByRole('button', { name: 'listingFeeds:saveAndEnable' });
    expect(api.detect).toHaveBeenCalledWith('url', { url: 'https://www.agency.example/listings' });
    expect(screen.getByDisplayValue('agency.example')).toBeInTheDocument();

    save();
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(api.create).toHaveBeenCalledWith({
      name: 'agency.example', baseUrl: 'https://www.agency.example/listings', adapterType: 'jsonApi',
      adapterConfig: { url: 'https://detected.example/api', inlineJson: 'x', endpoint: 'y' },
      fieldMap: { title: 'name', price: 'cost' }, enabled: true,
    });
  });

  it('detects an RSS feed', async () => {
    setup();
    pick('rss');
    type('https://your-site.com/feed/listings.xml', 'https://site.example/feed.xml');
    submit();
    await waitFor(() => expect(api.detect).toHaveBeenCalledWith('rss', { url: 'https://site.example/feed.xml' }));
  });

  it('sends the auth headers of a custom API', async () => {
    setup();
    pick('customApi');
    type('https://api.your-site.com/listings', 'https://api.example/v1');
    fireEvent.click(screen.getByRole('button', { name: 'listingFeeds:auth.basic' }));
    type('username', ' me ');
    type('••••••••', 'secret');
    submit();
    await waitFor(() => expect(api.detect).toHaveBeenCalledWith('customApi', {
      url: 'https://api.example/v1', authHeaders: { Authorization: `Basic ${btoa('me:secret')}` },
    }));
  });

  it('sends a bearer token', async () => {
    setup();
    pick('customApi');
    type('https://api.your-site.com/listings', 'https://api.example/v1');
    fireEvent.click(screen.getByRole('button', { name: 'listingFeeds:auth.bearer' }));
    type('eyJhbGci...', ' tok ');
    submit();
    await waitFor(() => expect(api.detect).toHaveBeenCalledWith('customApi', {
      url: 'https://api.example/v1', authHeaders: { Authorization: 'Bearer tok' },
    }));
  });

  it('asks for a sample when nothing was pasted, and explains invalid JSON', async () => {
    setup();
    pick('sampleJson');
    // The field is `required`; submit the form itself to reach the code's own check.
    const form = () => screen.getByRole('button', { name: /analyzeButton/ }).closest('form')!;
    fireEvent.submit(form());
    expect(await screen.findByText('listingFeeds:ui.addFeedWizard.pleasePasteAJsonSample')).toBeInTheDocument();
    type(/Modern apartment/, '[{ "a": ');
    fireEvent.submit(form());
    await waitFor(() => expect(screen.getByText(/listingFeeds:pasteJson\.invalid/)).toBeInTheDocument());
    expect(api.detect).not.toHaveBeenCalled();
  });

  it('unwraps MongoDB export values and stores a pasted sample inline', async () => {
    const { onSaved } = setup();
    pick('sampleJson');
    type(/Modern apartment/, '[{ "_id": { "$oid": "abc" }, "price": { "$numberLong": "95000" }, "at": { "$date": { "$numberLong": "0" } } }]');
    submit();
    await screen.findByRole('button', { name: 'listingFeeds:saveAndEnable' });
    expect(api.detect).toHaveBeenCalledWith('sampleJson', {
      sampleJson: JSON.stringify([{ _id: 'abc', price: 95000, at: '1970-01-01T00:00:00.000Z' }]),
    });
    save();
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    const input = api.create.mock.calls[0][0];
    expect(input.baseUrl).toBe('https://detected.example/api');
    expect(input.name).toBe('detected.example');
    expect(input.adapterConfig.endpoint).toBeUndefined();
    expect(JSON.parse(input.adapterConfig.inlineJson)).toEqual([{ _id: { $oid: 'abc' }, price: { $numberLong: '95000' }, at: { $date: { $numberLong: '0' } } }]);
  });

  it('uses the API URL as the endpoint of a pasted sample when given', async () => {
    const { onSaved } = setup();
    pick('sampleJson');
    type(/Modern apartment/, '[{"title":"A"}]');
    type('https://api.your-site.com/listings', 'https://api.example/live');
    submit();
    await screen.findByRole('button', { name: 'listingFeeds:saveAndEnable' });
    save();
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    const input = api.create.mock.calls[0][0];
    expect(input.baseUrl).toBe('https://api.example/live');
    expect(input.adapterConfig.endpoint).toBe('https://api.example/live');
    expect(input.adapterConfig.inlineJson).toBeUndefined();
  });

  it('shows the reason detection or saving failed, and goes back to the preview after a failed save', async () => {
    api.detect.mockRejectedValueOnce(new Error('cannot reach site'));
    setup();
    type('https://your-agency-website.com', 'https://agency.example');
    submit();
    expect(await screen.findByText('cannot reach site')).toBeInTheDocument();

    submit();
    await screen.findByRole('button', { name: 'listingFeeds:saveAndEnable' });
    api.create.mockRejectedValueOnce(new Error('limit reached'));
    save();
    expect(await screen.findByText('limit reached')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'listingFeeds:saveAndEnable' })).toBeInTheDocument();
  });
});
