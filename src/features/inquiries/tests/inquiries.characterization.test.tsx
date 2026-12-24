/**
 * Characterization tests for the inquiry modals, written before the P3-B4 move
 * and kept unchanged after it: what each modal shows, its validation messages,
 * the exact request it sends and the success view. The network is stubbed at
 * `fetch`, so the tests hold whichever client sends the request. The test i18n
 * setup renders translation keys, so texts are matched by key.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AgentInquiryModal, PropertyInquiryModal } from '@/src/features/inquiries';
import type { Property } from '@/src/shared/types/models';

vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { currentUser: null }, dispatch: vi.fn() }),
}));
vi.mock('@/src/shared/components/avatar/UserAvatar', () => ({ default: () => null }));

type Call = { url: string; init?: RequestInit };
let calls: Call[] = [];
let failWith: string | null = null;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  calls = [];
  failWith = null;
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.includes('/inquiries/')) {
      return failWith ? json({ message: failWith }, 400) : json({ message: 'ok', recipient: 'seller@test' });
    }
    return json({});
  }));
});
afterEach(() => vi.unstubAllGlobals());

const textOf = (el: Element) => (el.textContent ?? '').replace(/\s+/g, ' ').trim();
const field = (id: string) => document.getElementById(id) as HTMLInputElement;
const type = (id: string, value: string) => fireEvent.change(field(id), { target: { value, name: field(id).name } });
const sent = (suffix: string) => calls.filter(c => c.url.endsWith(suffix));
const submit = () => fireEvent.submit(document.querySelector('form') as HTMLFormElement);

const property = {
  id: 'p1', propertyId: 'BE-1001', title: 'Sea view flat', city: 'Budva', country: 'Montenegro',
  price: 250000, imageUrl: '',
} as unknown as Property;

describe('property inquiry modal', () => {
  const open = (onClose = vi.fn()) =>
    render(<PropertyInquiryModal property={property} isOpen onClose={onClose} defaultName="Ana" />);

  it('shows the listing and the form', () => {
    open();
    expect(textOf(document.body)).toMatchSnapshot();
  });

  it('renders nothing when closed', () => {
    render(<PropertyInquiryModal property={property} isOpen={false} onClose={vi.fn()} />);
    expect(document.querySelector('form')).toBeNull();
  });

  it('checks the email and the message before sending', () => {
    open();
    type('buyerEmail', 'not-an-email');
    submit();
    expect(screen.getByText('property:inquiry.validEmailRequired')).toBeTruthy();
    type('buyerEmail', 'ana@example.com');
    submit();
    expect(screen.getByText('property:inquiry.messageRequired')).toBeTruthy();
    expect(sent('/inquiries/property')).toHaveLength(0);
  });

  it('fills a template and sends the message with the listing reference', async () => {
    open();
    type('buyerEmail', ' ana@example.com ');
    fireEvent.click(screen.getByText('property:inquiry.scheduleViewing'));
    expect(field('message').value).toBe('property:inquiry.template1');
    submit();
    await waitFor(() => expect(sent('/inquiries/property')).toHaveLength(1));
    const [req] = sent('/inquiries/property');
    expect(req.init?.method).toBe('POST');
    expect(JSON.parse(String(req.init?.body))).toEqual({
      propertyId: 'p1', buyerName: 'Ana', buyerEmail: 'ana@example.com',
      message: '[BE-1001 - Sea view flat]\n\nproperty:inquiry.template1',
    });
    await screen.findByText('property:inquiry.successTitle');
  });

  it('shows the server message when sending fails', async () => {
    failWith = 'Too many inquiries';
    open();
    type('buyerEmail', 'ana@example.com');
    type('message', 'Hello');
    submit();
    await screen.findByText('Too many inquiries');
  });
});

describe('agent inquiry modal', () => {
  const agent = { id: 'a1', userId: 'u-agent', name: 'Marko Agent', agencyName: 'Adriatic Homes', city: 'Kotor', country: 'Montenegro' };
  const open = () => render(<AgentInquiryModal agent={agent} isOpen onClose={vi.fn()} />);

  it('shows the agent and the inquiry types', () => {
    open();
    expect(textOf(document.body)).toMatchSnapshot();
    expect(screen.getByRole('dialog').getAttribute('aria-label')).toBe('agents:inquiry.title');
  });

  it('checks the name first', () => {
    open();
    submit();
    expect(screen.getByText('agents:inquiry.nameRequired')).toBeTruthy();
  });

  it('prefills the message from the inquiry type and sends it to the agent user', async () => {
    open();
    type('ai-buyerName', ' Ana ');
    type('ai-buyerEmail', 'ana@example.com');
    fireEvent.click(screen.getByText('agents:inquiry.sellProperty'));
    expect(field('ai-message').value).toBe('agents:inquiry.template2');
    submit();
    await waitFor(() => expect(sent('/inquiries/agent')).toHaveLength(1));
    expect(JSON.parse(String(sent('/inquiries/agent')[0].init?.body))).toEqual({
      agentId: 'u-agent', buyerName: 'Ana', buyerEmail: 'ana@example.com', message: 'agents:inquiry.template2',
    });
  });

  it('keeps the message within 1000 characters', () => {
    open();
    type('ai-message', 'x'.repeat(1000));
    type('ai-message', 'x'.repeat(1001));
    expect(field('ai-message').value).toHaveLength(1000);
  });
});
