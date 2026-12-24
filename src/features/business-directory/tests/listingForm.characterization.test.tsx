/**
 * Characterization tests for the business listing forms, written before the
 * P3-B5 merge of the create and edit forms into one and kept unchanged after
 * it. The network is stubbed at `fetch`, so they hold whichever hooks and
 * files send the requests: the exact create (POST) and update (PUT) bodies,
 * the logo upload after the save, the validation order, and the edit form's
 * status toggle.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { formDraftKey, writeFormDraft } from '@/src/shared/utils/formDraftStorage';
import CreateBusinessListingForm from '@/src/features/business-directory/presentation/components/CreateBusinessListingForm';
import EditBusinessListingForm from '@/src/features/business-directory/EditBusinessListingForm.lazy';
import type { BusinessListing } from '@/src/shared/types/businessListing.types';

vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { currentUser: { id: 'u1', email: 'me@example.com', phone: '' } }, dispatch: vi.fn() }),
}));
vi.mock('@/src/features/seller/MapLocationPicker.lazy', () => ({ default: () => null }));

class MemoryStorage implements Storage {
  private items = new Map<string, string>();
  get length() { return this.items.size; }
  clear() { this.items.clear(); }
  getItem(key: string) { return this.items.has(key) ? this.items.get(key)! : null; }
  key(index: number) { return Array.from(this.items.keys())[index] ?? null; }
  removeItem(key: string) { this.items.delete(key); }
  setItem(key: string, value: string) { this.items.set(key, String(value)); }
}

type Call = { method: string; path: string; body?: unknown };
let calls: Call[] = [];
let failSave = false;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  calls = [];
  failSave = false;
  Object.defineProperty(window, 'localStorage', { value: new MemoryStorage(), configurable: true, writable: true });
  window.HTMLElement.prototype.scrollIntoView = vi.fn();
  tokenService.setAccessToken('test-token');
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    const method = init?.method ?? 'GET';
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : init?.body instanceof FormData ? [...init.body.keys()] : undefined;
    calls.push({ method, path, body });
    if (failSave && (method === 'POST' || method === 'PUT') && path.startsWith('/business-listings')) {
      return json({ message: 'Server says no' }, 400);
    }
    if (path === '/business-listings' && method === 'POST') return json({ listing: { id: 'new1' }, message: 'ok' });
    if (/^\/business-listings\/\w+$/.test(path) && method === 'PUT') return json({ listing: { id: 'b1' }, message: 'ok' });
    if (path === '/business-listings/categories') return json({ categories: [], custom: [] });
    if (path.endsWith('/upload-logo')) return json({ logoUrl: 'x', message: 'ok' });
    return json({});
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  tokenService.clearTokens();
});

const renderWithQuery = (ui: React.ReactElement) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);

const saves = () => calls.filter(c => c.path.startsWith('/business-listings') && (c.method === 'POST' || c.method === 'PUT'));
const submit = () => fireEvent.click(document.querySelector<HTMLButtonElement>('button[type="submit"]')!);

const createDraft = {
  listingType: 'individual',
  formData: {
    name: '  Drita Cleaning ', description: 'Homes and offices', category: 'cleaning', customCategory: 'ignored',
    services: ['Deep clean'], contactPhone: '+38344123456', contactEmail: '', website: ' https://drita.example ',
    address: 'Prishtina, Kosovo', city: 'Prishtina', country: 'Kosovo', whatsapp: '', viber: '',
    languages: [], licenseNumber: '', serviceAreas: ['Prizren'], paymentMethods: ['cash'],
    socialMedia: { facebook: 'https://fb.com/drita', instagram: '', linkedin: '', tiktok: '' },
    businessHours: { monday: '9-17' },
  },
  contactPhone: '+38344123456', whatsappPhone: '+38344999888', viberPhone: '',
  lat: 42.6629, lng: 21.1655,
};

describe('create form', () => {
  it('posts only the filled fields, trimmed', async () => {
    writeFormDraft(formDraftKey('business-listing', 'u1'), createDraft);
    const onSuccess = vi.fn();
    renderWithQuery(<CreateBusinessListingForm onBack={vi.fn()} onSuccess={onSuccess} />);
    submit();
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(saves()).toEqual([{
      method: 'POST', path: '/business-listings', body: {
        listingType: 'individual', name: 'Drita Cleaning', category: 'cleaning', contactPhone: '+38344123456',
        city: 'Prishtina', country: 'Kosovo', description: 'Homes and offices', services: ['Deep clean'],
        website: 'https://drita.example', address: 'Prishtina, Kosovo', latitude: 42.6629, longitude: 21.1655,
        whatsapp: '+38344999888', serviceAreas: ['Prizren'], paymentMethods: ['cash'],
        socialMedia: { facebook: 'https://fb.com/drita' }, businessHours: { monday: '9-17' },
      },
    }]);
  });

  it('shows the server message when the save fails', async () => {
    failSave = true;
    writeFormDraft(formDraftKey('business-listing', 'u1'), createDraft);
    const onSuccess = vi.fn();
    renderWithQuery(<CreateBusinessListingForm onBack={vi.fn()} onSuccess={onSuccess} />);
    submit();
    await screen.findByText('Server says no');
    expect(onSuccess).not.toHaveBeenCalled();
  });
});

const listing = {
  id: 'b1', owner: { id: 'u1' }, listingType: 'business', name: 'Drita Cleaning', slug: 'drita',
  description: 'Homes', category: 'other', customCategory: 'Window cleaning', services: ['Windows'],
  contactPhone: '+38344123456', contactEmail: 'shop@example.com', website: 'https://drita.example',
  address: 'Rr. 1', city: 'Prishtina', country: 'Kosovo', latitude: 42.66, longitude: 21.16,
  whatsapp: '', viber: '+38344111222', languages: ['Albanian'], yearEstablished: 2010, licenseNumber: 'L-1',
  serviceAreas: [], priceRange: undefined, paymentMethods: [], socialMedia: { instagram: 'https://instagram.com/drita' },
  businessHours: {}, isActive: true,
} as unknown as BusinessListing;

describe('edit form', () => {
  it('puts every field, with cleared ones sent empty so the server removes them', async () => {
    const onSuccess = vi.fn();
    renderWithQuery(<EditBusinessListingForm listing={listing} onBack={vi.fn()} onSuccess={onSuccess} />);
    fireEvent.change(document.getElementById('edit-description')!, { target: { name: 'description', value: '  ' } });
    fireEvent.change(document.getElementById('edit-website')!, { target: { name: 'website', value: '' } });
    submit();
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(saves()).toEqual([{
      method: 'PUT', path: '/business-listings/b1', body: {
        listingType: 'business', name: 'Drita Cleaning', category: 'other', contactPhone: '+38344123456',
        city: 'Prishtina', country: 'Kosovo', isActive: true, customCategory: 'Window cleaning',
        description: '', services: ['Windows'], contactEmail: 'shop@example.com', website: '', address: 'Rr. 1',
        latitude: 42.66, longitude: 21.16, whatsapp: '', viber: '+38344111222', languages: ['Albanian'],
        yearEstablished: 2010, licenseNumber: 'L-1', serviceAreas: [], paymentMethods: [],
        socialMedia: { instagram: 'https://instagram.com/drita' }, businessHours: {},
      },
    }]);
  });

  it('sends the status toggle and uploads a new logo after the save', async () => {
    const onSuccess = vi.fn();
    renderWithQuery(<EditBusinessListingForm listing={listing} onBack={vi.fn()} onSuccess={onSuccess} />);
    const statusToggle = screen.getAllByRole('button').find(b => b.className.includes('bg-emerald-500'))!;
    fireEvent.click(statusToggle);
    const logo = new File(['png'], 'logo.png', { type: 'image/png' });
    const [logoInput] = document.querySelectorAll<HTMLInputElement>('input[type="file"]');
    await act(async () => { fireEvent.change(logoInput, { target: { files: [logo] } }); });
    submit();
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect((saves()[0].body as { isActive: boolean }).isActive).toBe(false);
    const order = calls.filter(c => c.method !== 'GET').map(c => `${c.method} ${c.path}`);
    expect(order).toEqual(['PUT /business-listings/b1', 'POST /business-listings/b1/upload-logo']);
    expect(calls.find(c => c.path.endsWith('/upload-logo'))!.body).toEqual(['logo']);
  });

  it('asks for the phone when it is too short', async () => {
    renderWithQuery(<EditBusinessListingForm listing={{ ...listing, contactPhone: '+383441' }} onBack={vi.fn()} onSuccess={vi.fn()} />);
    submit();
    await screen.findByText('form.errors.phoneRequired');
    expect(saves()).toEqual([]);
  });
});
