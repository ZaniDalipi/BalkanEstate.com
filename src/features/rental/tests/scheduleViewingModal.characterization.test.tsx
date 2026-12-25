/**
 * Characterization tests for ScheduleViewingModal, written before the P3-B6d split and kept
 * unchanged after it: the availability request and its fallback to the listing's own visit
 * settings, the three steps, the field checks, the POST /viewings body, a slot taken meanwhile
 * (409), the calendar file, and closing with unsaved changes.
 */
import React from 'react';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Property } from '@/src/shared/types/models';

const h = vi.hoisted(() => ({ apiRequest: vi.fn() }));

// The availability GET goes through the real client (onto the stubbed fetch); the POST is mocked.
vi.mock('@/src/infrastructure/api', async (importOriginal) => {
  const real = await importOriginal<{ apiRequest: (endpoint: string, opts?: { method?: string }) => Promise<unknown> }>();
  return {
    ...real,
    apiRequest: (endpoint: string, opts?: { method?: string }) =>
      (opts?.method ? h.apiRequest(endpoint, opts) : real.apiRequest(endpoint, opts)),
  };
});

const translate = (key: string, fallback?: unknown) => (typeof fallback === 'string' ? fallback : key);
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: translate, i18n: { language: 'en' } }),
}));

import ScheduleViewingModal from '../presentation/components/ScheduleViewingModal';
import { API_CONFIG } from '@/src/shared/constants/app.constants';

const property = {
  id: 'p1', title: 'Flat in Tirana', address: 'Rruga 1', city: 'Tirana', country: 'Albania',
  propertyType: 'apartment', images: [], price: 500,
} as unknown as Property;

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const tomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); return d; };
const tomorrowLabel = () => tomorrow().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

let fetchMock: ReturnType<typeof vi.fn>;
const availability = (overrides: Record<string, unknown> = {}) => ({
  enabled: true, days: [0, 1, 2, 3, 4, 5, 6], timeSlots: ['10:00', '10:30'], slotDurationMinutes: 30,
  notes: '', bookedSlots: [`${ymd(tomorrow())}_10:00`], ...overrides,
});

beforeEach(() => {
  h.apiRequest.mockReset().mockResolvedValue({});
  fetchMock = vi.fn().mockResolvedValue({ ok: true, headers: new Headers({ 'content-type': 'application/json' }), json: async () => availability() });
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const open = (p: Property = property) => {
  const onClose = vi.fn();
  // The availability is a query: each modal gets its own cache, without retries.
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><ScheduleViewingModal property={p} isOpen onClose={onClose} /></QueryClientProvider>);
  return { onClose };
};

const pickTomorrowAt = async (time: string) => {
  fireEvent.click(await screen.findByText(tomorrowLabel()));
  fireEvent.click(screen.getByRole('button', { name: time }));
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
};

const fillDetails = (name: string, email: string) => {
  fireEvent.change(screen.getByPlaceholderText('John Doe'), { target: { value: name } });
  fireEvent.change(screen.getByPlaceholderText('john@example.com'), { target: { value: email } });
};

describe('ScheduleViewingModal', () => {
  it('asks for availability with cookies, and greys out a booked slot', async () => {
    open();
    await screen.findByText(tomorrowLabel());
    expect(fetchMock).toHaveBeenCalledWith(`${API_CONFIG.BASE_URL}/viewings/availability/p1`, expect.objectContaining({ credentials: 'include' }));
    fireEvent.click(screen.getByText(tomorrowLabel()));
    expect((screen.getByRole('button', { name: '10:00 AM' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: '10:30 AM' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('checks the details, then sends the request and confirms it', async () => {
    open();
    await pickTomorrowAt('10:30 AM');
    fillDetails('Ana', 'not-an-email');
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    expect(screen.getByText('Please enter a valid email')).toBeTruthy();

    fillDetails('  Ana  ', 'ana@example.com');
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Request' }));
    await screen.findByText('Viewing Request Sent!');
    expect(h.apiRequest).toHaveBeenCalledWith('/viewings', {
      method: 'POST',
      body: {
        propertyId: 'p1', date: ymd(tomorrow()), timeSlot: '10:30',
        visitorName: 'Ana', visitorEmail: 'ana@example.com', visitorPhone: undefined, visitorMessage: undefined,
      },
    });
  });

  it('a slot taken meanwhile (409) sends the visitor back to pick another, with the reason', async () => {
    h.apiRequest.mockRejectedValue(Object.assign(new Error('Slot already booked'), { statusCode: 409 }));
    open();
    await pickTomorrowAt('10:30 AM');
    fillDetails('Ana', 'ana@example.com');
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Request' }));
    await screen.findByText('Slot already booked');
    expect(screen.getByText('Select a date')).toBeTruthy();
    expect((screen.getByRole('button', { name: '10:30 AM' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('falls back to the listing\'s own visit hours when availability cannot be fetched', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500, headers: new Headers({ 'content-type': 'application/json' }), json: async () => ({}) });
    open({ ...property, visitAvailability: { enabled: true, days: [0, 1, 2, 3, 4, 5, 6], startTime: '09:00', endTime: '10:00', slotDurationMinutes: 20 } } as unknown as Property);
    fireEvent.click(await screen.findByText(tomorrowLabel()));
    expect(screen.getAllByRole('button', { name: /AM$/ }).map(b => b.textContent)).toEqual(['9:00 AM', '9:20 AM', '9:40 AM']);
  });

  it('says scheduling is not set up when neither source has it', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    open();
    expect(await screen.findByText('Online Scheduling Not Available')).toBeTruthy();
  });

  it('offers the calendar file for the booked time', async () => {
    const blobs: Blob[] = [];
    const createObjectURL = vi.fn((b: Blob) => { blobs.push(b); return 'blob:x'; });
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    open();
    await pickTomorrowAt('10:30 AM');
    fillDetails('Ana', 'ana@example.com');
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Request' }));
    fireEvent.click(await screen.findByRole('button', { name: /Add to Calendar/ }));
    const text = await blobs[0].text();
    const lines = text.split('\r\n');
    expect(lines.slice(0, 4)).toEqual(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BalkanEstate//Viewing//EN', 'BEGIN:VEVENT']);
    expect(lines).toContain('LOCATION:Rruga 1, Tirana, Albania');
    expect(lines).toContain('SUMMARY:rental:viewing.ics.summary - Flat in Tirana');
    const start = lines.find(l => l.startsWith('DTSTART:'))!;
    const end = lines.find(l => l.startsWith('DTEND:'))!;
    expect(start).toMatch(/^DTSTART:\d{8}T\d{6}Z$/);
    const toMs = (s: string) => Date.parse(s.replace(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/, '$1-$2-$3T$4:$5:$6Z'));
    expect(toMs(end.slice(6)) - toMs(start.slice(8))).toBe(30 * 60 * 1000);
  });

  it('Esc closes at once when nothing was entered, and asks first when something was', async () => {
    const { onClose } = open();
    await screen.findByText(tomorrowLabel());
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText(tomorrowLabel()));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Discard Changes?')).toBeTruthy();
  });
});
