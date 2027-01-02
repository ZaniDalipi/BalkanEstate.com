/** Every form in a window: something typed is never thrown away without asking, and an untouched form closes at once. */
import React, { useState } from 'react';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({
    t: (key: string, text?: unknown) =>
      typeof text === 'string' ? text : (text as { defaultValue?: string } | undefined)?.defaultValue ?? key,
  }),
}));
vi.mock('@/context/AppContext', () => ({ useAppContext: () => ({ state: { currentUser: { id: 'u1' } }, dispatch: vi.fn() }) }));

const { default: RsvpDialog } = await import('@/src/features/open-houses/components/RsvpDialog');
const { default: AskForMoreDialog } = await import('@/src/features/usage/presentation/components/AskForMoreDialog');
const { default: FeaturedSubscriptionDialog } = await import('@/components/shared/FeaturedSubscriptionDialog');
const { default: AgentInquiryModal } = await import('@/src/features/inquiries/components/AgentInquiryModal');
const { NumberDialog } = await import('@/src/features/admin/components/residences/NumberDialog');
const { useChangedSinceOpen } = await import('./useChangedSinceOpen');

const onClose = vi.fn();
const esc = () => act(() => { fireEvent.keyDown(document.body, { key: 'Escape' }); });
const clickOutside = () => fireEvent.click(document.querySelector<HTMLElement>('.fixed.inset-0')!);
const asked = () => screen.queryByText('Discard Changes?');
const show = (form: React.ReactNode) => render(<QueryClientProvider client={new QueryClient()}>{form}</QueryClientProvider>);

beforeEach(() => {
  onClose.mockClear();
  const kept = new Map<string, string>();
  vi.mocked(localStorage.getItem).mockImplementation((key) => kept.get(key) ?? null);
  vi.mocked(localStorage.setItem).mockImplementation((key, value) => { kept.set(key, value); });
  vi.mocked(localStorage.removeItem).mockImplementation((key) => { kept.delete(key); });
  document.body.innerHTML = '';
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{"products":[]}')));
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() }));
});

const FORMS: [string, () => React.ReactElement, () => HTMLElement, () => void][] = [
  ['the open house sign-up, by clicking outside',
    () => <RsvpDialog open whenLabel="Sat" defaults={{ name: 'Ana', email: 'ana@try.test', phone: '' }} submitting={false} serverError={null} onSubmit={vi.fn()} onClose={onClose} />,
    () => screen.getByLabelText('Your name'), clickOutside],
  ['the open house sign-up, with Esc',
    () => <RsvpDialog open whenLabel="Sat" defaults={{ name: 'Ana', email: 'ana@try.test', phone: '' }} submitting={false} serverError={null} onSubmit={vi.fn()} onClose={onClose} />,
    () => screen.getByLabelText('Your name'), esc],
  ['asking for more listings, with Esc', () => <AskForMoreDialog name="listings" onClose={onClose} />, () => screen.getAllByRole('textbox')[1], esc],
  ['the coupon in "Get Featured", by clicking outside', () => <FeaturedSubscriptionDialog isOpen onClose={onClose} agencyId="a1" />, () => screen.getByRole('textbox'), clickOutside],
  ['a number in admin, by clicking outside',
    () => <NumberDialog title="Limit" label="Limit" initial="5" validate={() => null} submitLabel="Save" onSubmit={vi.fn()} onClose={onClose} />,
    () => screen.getByRole('spinbutton'), clickOutside],
  ['a number in admin, with Esc',
    () => <NumberDialog title="Limit" label="Limit" initial="5" validate={() => null} submitLabel="Save" onSubmit={vi.fn()} onClose={onClose} />,
    () => screen.getByRole('spinbutton'), esc],
];

describe.each(FORMS)('%s', (_, form, input, leave) => {
  it('asks, keeps what was typed, and closes on "Discard"', () => {
    show(form());
    fireEvent.change(input(), { target: { value: '12' } });
    leave();
    expect(asked()).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
    esc();
    expect(asked()).toBeNull();
    expect((input() as HTMLInputElement).value).toBe('12');
    leave();
    fireEvent.click(screen.getByText('Discard'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes at once when nothing was typed', () => {
    show(form());
    leave();
    expect(asked()).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('a message to an agent, which is kept as a draft', () => {
  const Page = () => {
    const [open, setOpen] = useState(true);
    return open
      ? <AgentInquiryModal isOpen agent={{ id: 'g1', name: 'Milo' }} onClose={() => setOpen(false)} />
      : <button onClick={() => setOpen(true)}>open</button>;
  };
  const message = () => document.querySelector<HTMLTextAreaElement>('textarea')!;
  const typeAndLeave = () => {
    show(<Page />);
    fireEvent.change(message(), { target: { value: 'Hello' } });
    clickOutside();
    expect(screen.getByText('Leave this form?')).toBeTruthy();
  };

  it('stays open with "Keep editing"', () => {
    typeAndLeave();
    fireEvent.click(screen.getByText('Keep editing'));
    expect(message().value).toBe('Hello');
  });
  it('is still there after "Save draft and leave"', () => {
    typeAndLeave();
    fireEvent.click(screen.getByText('Save draft and leave'));
    fireEvent.click(screen.getByText('open'));
    expect(message().value).toBe('Hello');
  });
  it('is gone after "Discard and leave"', () => {
    typeAndLeave();
    fireEvent.click(screen.getByText('Discard and leave'));
    fireEvent.click(screen.getByText('open'));
    expect(message().value).toBe('');
  });
});

describe('useChangedSinceOpen', () => {
  const start = (value: string, open: boolean) =>
    renderHook((p: { value: string; open: boolean }) => useChangedSinceOpen(p.value, p.open), { initialProps: { value, open } });

  it('compares with what the form opened with, each time it opens', () => {
    const { result, rerender } = start('a', false);
    expect(result.current.changed).toBe(false);
    rerender({ value: 'b', open: true });
    expect(result.current).toEqual({ changed: false, start: 'b' });
    rerender({ value: 'c', open: true });
    expect(result.current).toEqual({ changed: true, start: 'b' });
    rerender({ value: 'b', open: true });
    expect(result.current.changed).toBe(false);
    rerender({ value: 'c', open: false });
    rerender({ value: 'c', open: true });
    expect(result.current.changed).toBe(false);
  });
});
