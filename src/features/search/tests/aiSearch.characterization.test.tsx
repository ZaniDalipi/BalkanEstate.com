/**
 * Characterization tests for the AI search assistant, written before the P3-B6c split and kept
 * unchanged after it (except mock and import paths, which follow the move): the chat round trip,
 * the automatic apply of a final query, the swipe deck (save, skip, visit, done), the proceed
 * button with its filter pills, the no-match and error replies, the message limit, and the voice
 * input (language from <html lang>, transcript sent when speech ends). The test i18n mock returns
 * keys; there is no speech synthesis in jsdom, so replies are not spoken.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { AiSearchQuery, ChatMessage, Property } from '@/src/shared/types/models';

const h = vi.hoisted(() => ({
  chat: vi.fn(),
  toggleSaved: vi.fn(),
  saved: [] as Array<{ id: string }>,
  navigate: vi.fn(),
}));

vi.mock('@/src/infrastructure/ai/geminiService', () => ({ getAiChatResponse: h.chat }));
vi.mock('@/src/features/saved', () => ({ useSavedHomes: () => h.saved, useToggleSavedHome: () => h.toggleSaved }));
vi.mock('@/src/features/search/presentation/hooks/useFeatureMatches', () => ({ useFeatureMatches: () => undefined }));
vi.mock('@/src/app/router/navigation', () => ({ navigate: h.navigate, localizePath: (p: string) => p }));
vi.mock('@/shared/utils/pwa', () => ({ shouldOpenInNewTab: () => false }));
vi.mock('@/src/features/search/presentation/components/ai/AiMessageLimitModal', () => ({
  default: ({ isOpen, limitInfo }: { isOpen: boolean; limitInfo: { limit: number } | null }) =>
    isOpen ? <div data-testid="limit-modal">{limitInfo?.limit}</div> : null,
}));

import AiSearch from '../presentation/components/ai/AiSearch';

const home = (id: string, city: string): Property => ({
  id, city, country: 'Albania', lat: 41.3, lng: 19.8, price: 90_000, listingType: 'sale', status: 'active',
  title: `Flat ${id}`, address: '', description: '', beds: 2, baths: 1, sqft: 60, propertyType: 'apartment',
  createdAt: Date.now(), imageUrl: '',
}) as unknown as Property;

const HOMES = [home('a', 'Tirana'), home('b', 'Tirana'), home('c', 'Durrës')];
const FINAL: AiSearchQuery = { location: 'Tirana', beds: 2, maxPrice: 100_000, propertyType: 'apartment' } as AiSearchQuery;

let onApplyFilters: ReturnType<typeof vi.fn<(query: AiSearchQuery) => void>>;
let historyLog: ChatMessage[][];

const Harness = ({ properties = HOMES }: { properties?: Property[] }) => {
  const [history, setHistory] = React.useState<ChatMessage[]>([]);
  return (
    <AiSearch
      properties={properties}
      onApplyFilters={onApplyFilters}
      isMobile={false}
      history={history}
      onHistoryChange={(next) => { historyLog.push(next); setHistory(next); }}
    />
  );
};

const send = async (text: string) => {
  fireEvent.change(screen.getByPlaceholderText('ai.placeholder'), { target: { value: text } });
  await act(async () => { fireEvent.submit(screen.getByPlaceholderText('ai.placeholder').closest('form')!); });
};
/** The deck's buttons in order: skip, visit, save. */
const deck = () => Array.from(screen.getByText('ai.swipeHint').previousElementSibling!.querySelectorAll('button'));

beforeEach(() => {
  onApplyFilters = vi.fn<(query: AiSearchQuery) => void>();
  historyLog = [];
  h.saved = [];
  [h.chat, h.toggleSaved, h.navigate].forEach(fn => fn.mockReset());
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.documentElement.lang = '';
});

describe('the conversation', () => {
  it('starts with suggestions; one is sent 50ms after it is picked', async () => {
    vi.useFakeTimers();
    h.chat.mockResolvedValue({ responseMessage: 'Which city?', isFinalQuery: false });
    render(<Harness />);
    expect(screen.getByText('ai.assistantTitle')).toBeInTheDocument();
    fireEvent.click(screen.getByText('ai.suggestion1'));
    expect(h.chat).not.toHaveBeenCalled();
    await act(async () => { vi.advanceTimersByTime(50); });
    expect(h.chat).toHaveBeenCalledWith([{ sender: 'user', text: 'ai.suggestion1' }], HOMES);
  });

  it('shows the question at once, thinks, then adds the reply', async () => {
    let reply!: (v: unknown) => void;
    h.chat.mockReturnValue(new Promise(r => { reply = r; }));
    render(<Harness />);
    await send('  flat in Tirana  ');
    expect(historyLog[0]).toEqual([{ sender: 'user', text: 'flat in Tirana' }]);
    expect(screen.getByText('flat in Tirana')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('ai.placeholder')).toHaveValue('');
    expect(screen.getByPlaceholderText('ai.placeholder')).toBeDisabled();
    await act(async () => { reply({ responseMessage: 'How many bedrooms?', isFinalQuery: false }); });
    expect(historyLog.at(-1)).toEqual([
      { sender: 'user', text: 'flat in Tirana' },
      { sender: 'ai', text: 'How many bedrooms?' },
    ]);
    expect(onApplyFilters).not.toHaveBeenCalled();
  });

  it('does not send an empty message', async () => {
    render(<Harness />);
    await send('   ');
    expect(h.chat).not.toHaveBeenCalled();
  });

  it('answers a failed call with a connection error', async () => {
    h.chat.mockRejectedValue(new Error('offline'));
    render(<Harness />);
    await send('hi');
    expect(historyLog.at(-1)?.at(-1)).toEqual({ sender: 'ai', text: 'ai.connectionError' });
    expect(screen.queryByTestId('limit-modal')).toBeNull();
  });

  it('opens the upgrade dialog when the message limit is reached', async () => {
    h.chat.mockRejectedValue({ statusCode: 429, details: { limit: 20, used: 20, remaining: 0, resetDate: '2026-12-31' } });
    render(<Harness />);
    await send('hi');
    expect(screen.getByTestId('limit-modal')).toHaveTextContent('20');
    expect(historyLog.at(-1)?.at(-1)).toEqual({ sender: 'ai', text: 'ai.limitReached.chatMessage' });
  });
});

describe('a final query', () => {
  it('is applied once on its own, and opens the matches as a deck', async () => {
    h.chat.mockResolvedValue({ responseMessage: 'Here you go', isFinalQuery: true, searchQuery: FINAL });
    render(<Harness />);
    await send('2 bed flat in Tirana under 100k');
    expect(onApplyFilters).toHaveBeenCalledTimes(1);
    expect(onApplyFilters).toHaveBeenCalledWith(FINAL);
    expect(screen.getByText('ai.swipeTitle')).toBeInTheDocument();
    expect(screen.getByText('ai.foundSwipe')).toBeInTheDocument();
  });

  it('saves a right swipe (once), skips a left one, and ends on the favourites link', async () => {
    h.saved = [{ id: 'b' }];
    h.chat.mockResolvedValue({ responseMessage: 'ok', isFinalQuery: true, searchQuery: FINAL });
    render(<Harness />);
    await send('flat in Tirana');
    act(() => { fireEvent.click(deck()[2]); });
    expect(h.toggleSaved).toHaveBeenCalledTimes(1);
    expect(h.toggleSaved.mock.calls[0][0].id).toBe('a');
    act(() => { fireEvent.click(deck()[2]); });
    expect(h.toggleSaved).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.getByText('ai.swipeDone')).toBeInTheDocument());
    fireEvent.click(screen.getByText('ai.goToFavorites'));
    expect(h.navigate).toHaveBeenCalledWith('/saved-properties');
  });

  it('visits the card on top, closing the deck', async () => {
    h.chat.mockResolvedValue({ responseMessage: 'ok', isFinalQuery: true, searchQuery: FINAL });
    render(<Harness />);
    await send('flat in Tirana');
    act(() => { fireEvent.click(deck()[0]); });
    act(() => { fireEvent.click(deck()[1]); });
    expect(h.navigate).toHaveBeenCalledWith(expect.stringMatching(/^\/property\//), { state: { property: expect.objectContaining({ id: 'b' }) } });
    await waitFor(() => expect(screen.queryByText('ai.swipeHint')).toBeNull());
  });

  it('closed deck: shows the filters as pills and a proceed button with the match count', async () => {
    h.chat.mockResolvedValue({ responseMessage: 'ok', isFinalQuery: true, searchQuery: FINAL });
    render(<Harness />);
    await send('flat in Tirana');
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => expect(screen.getByText('ai.viewMatches')).toBeInTheDocument());
    expect(screen.getByText('Tirana')).toBeInTheDocument();
    expect(screen.getByText('apartment')).toBeInTheDocument();
    expect(screen.getByText('≤ €100.000')).toBeInTheDocument();
    const proceed = screen.getByRole('button', { name: 'ai.proceed (2)' });
    fireEvent.click(proceed);
    expect(onApplyFilters).toHaveBeenCalledTimes(2);
  });

  it('says so when nothing loaded matches', async () => {
    h.chat.mockResolvedValue({ responseMessage: 'ok', isFinalQuery: true, searchQuery: { location: 'Sofia' } });
    render(<Harness />);
    await send('flat in Sofia');
    expect(screen.getByText('ai.noResults')).toBeInTheDocument();
    expect(screen.queryByText('ai.swipeHint')).toBeNull();
    expect(screen.getByRole('button', { name: 'ai.proceed (0)' })).toBeInTheDocument();
  });
});

describe('voice input', () => {
  it('is offered only where the browser can listen', () => {
    render(<Harness />);
    expect(screen.queryByRole('button', { name: 'search:ui.aiSearch.startVoiceAssistant' })).toBeNull();
  });

  it('listens in the page language and sends what was heard when speech ends', async () => {
    vi.useFakeTimers();
    const instances: Array<Record<string, unknown> & { start: () => void; stop: () => void; abort: () => void }> = [];
    class FakeRecognition {
      [k: string]: unknown;
      start = vi.fn(() => (this.onstart as () => void)());
      stop = vi.fn();
      abort = vi.fn();
      constructor() { instances.push(this as never); }
    }
    vi.stubGlobal('SpeechRecognition', FakeRecognition);
    document.documentElement.lang = 'sq';
    h.chat.mockResolvedValue({ responseMessage: 'ok', isFinalQuery: false });
    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: 'search:ui.aiSearch.startVoiceAssistant' }));
    const rec = instances[0];
    expect(rec.lang).toBe('sq-AL');
    expect(rec.interimResults).toBe(true);
    expect(screen.getByRole('button', { name: 'search:ui.aiSearch.stopRecording' })).toBeInTheDocument();

    const result = (text: string, isFinal: boolean) => ({ resultIndex: 0, results: [Object.assign([{ transcript: text }], { isFinal })] });
    act(() => { (rec.onresult as (e: unknown) => void)(result('vila', false)); });
    expect(screen.getByText('vila')).toBeInTheDocument();
    act(() => { (rec.onresult as (e: unknown) => void)(result('vila në Durrës', true)); });
    act(() => { (rec.onend as () => void)(); });
    await act(async () => { vi.advanceTimersByTime(100); });
    expect(h.chat).toHaveBeenCalledWith([{ sender: 'user', text: 'vila në Durrës' }], HOMES);
  });
});
