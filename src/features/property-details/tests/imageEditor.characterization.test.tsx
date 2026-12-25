/**
 * Characterization of the listing photo editor before its split: the markup
 * while the photo loads and once it is shown (snapshots); the cache-busted,
 * CORS-enabled load and its plain retry; the fit on load and on resize;
 * drawing with mouse and touch in photo coordinates, colour, width and undo;
 * download; and sending to the seller's chat (an existing or a new
 * conversation, the success dialog, Go to chat, failures). jsdom has no
 * canvas or image loading, so both are faked; the shared test i18n renders
 * translation keys.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Property } from '@/src/shared/types/models';

const m = vi.hoisted(() => ({
  conversations: [] as { id: string; property?: { id: string } }[],
  add: vi.fn(), setActive: vi.fn(), createConversation: vi.fn(), upload: vi.fn(), send: vi.fn(),
  navigate: vi.fn(), saveImage: vi.fn(), showAlert: vi.fn(),
}));
vi.mock('@/src/features/messaging', () => ({
  conversationActions: { add: m.add, setActive: m.setActive },
  conversationsNow: () => ({ conversations: m.conversations }),
  createConversation: m.createConversation,
  sendChatMessage: m.send,
  uploadChatImage: m.upload,
}));
vi.mock('@/src/app/router/navigation', () => ({ navigate: m.navigate }));
vi.mock('@/src/shared/utils/pwa', async (orig) => ({ ...(await orig<object>()), saveImage: m.saveImage }));
vi.mock('@/src/app/store/dialogsStore', () => ({ dialogActions: { showAlert: m.showAlert } }));

import { ImageEditorModal } from '@/src/features/property-details/presentation/components/listing/ImageEditorModal';

/** An image that loads when the test says so. */
class FakeImage {
  static last: FakeImage | null = null;
  crossOrigin = '';
  src = '';
  width = 1600;
  height = 1200;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor() { FakeImage.last = this; }
}

type Call = [string, ...unknown[]];
const ctxCalls: Call[] = [];
const fakeCtx = new Proxy({} as Record<string, unknown>, {
  get: (target, key: string) => (key in target ? target[key] : (...args: unknown[]) => { ctxCalls.push([key, ...args]); }),
  set: (target, key: string, value) => { target[key] = value; ctxCalls.push([`set:${key}`, value]); return true; },
});

const property = { id: 'p1', title: 'Flat' } as Property;
const URL_ = 'https://img.example.test/a.jpg';

const loadImage = () => act(() => { FakeImage.last!.onload!(); });
const fit = () => act(() => { vi.advanceTimersByTime(50); });
const canvas = () => document.querySelector('canvas')!;
const strokes = () => ctxCalls.filter(c => c[0] === 'moveTo' || c[0] === 'lineTo');

describe('ImageEditorModal (characterization)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    vi.setSystemTime(new Date('2026-05-01T10:00:00Z'));
    vi.stubGlobal('Image', FakeImage);
    ctxCalls.length = 0;
    m.conversations = [];
    Object.values(m).forEach(f => typeof f === 'function' && (f as ReturnType<typeof vi.fn>).mockReset());
    m.saveImage.mockResolvedValue(undefined);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(fakeCtx as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,AAA');
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (cb: BlobCallback) { cb(new Blob(['x'], { type: 'image/png' })); });
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('the editor while the photo loads, and once it is shown', () => {
    const { container } = render(<ImageEditorModal imageUrl={URL_} property={property} onClose={vi.fn()} />);
    expect(container.innerHTML).toMatchSnapshot();
    loadImage();
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('loads the photo cache-busted with CORS, and retries the plain URL on error', () => {
    render(<ImageEditorModal imageUrl={URL_} property={property} onClose={vi.fn()} />);
    expect(FakeImage.last!.crossOrigin).toBe('anonymous');
    expect(FakeImage.last!.src).toBe(`${URL_}?_cb=${Date.now()}`);
    act(() => { FakeImage.last!.onerror!(); });
    expect(FakeImage.last!.src).toBe(URL_);
    render(<ImageEditorModal imageUrl={`${URL_}?w=1`} property={property} onClose={vi.fn()} />);
    expect(FakeImage.last!.src).toBe(`${URL_}?w=1&_cb=${Date.now()}`);
  });

  it('fits the photo 50 ms after it loads, at 95% and centred, and again on resize', () => {
    render(<ImageEditorModal imageUrl={URL_} property={property} onClose={vi.fn()} />);
    loadImage();
    ctxCalls.length = 0;
    fit();
    expect(ctxCalls.find(c => c[0] === 'translate')).toEqual(['translate', 20, 15]);
    expect(ctxCalls.find(c => c[0] === 'scale')).toEqual(['scale', 0.475, 0.475]);
    expect(ctxCalls.find(c => c[0] === 'drawImage')?.slice(2)).toEqual([0, 0]);
    ctxCalls.length = 0;
    act(() => { window.dispatchEvent(new Event('resize')); });
    expect(ctxCalls.find(c => c[0] === 'translate')).toEqual(['translate', 20, 15]);
  });

  it('draws with the mouse in photo coordinates, in the chosen colour and width, and undoes', () => {
    render(<ImageEditorModal imageUrl={URL_} property={property} onClose={vi.fn()} />);
    loadImage();
    fit();
    const undo = screen.getAllByRole('button')[5] as HTMLButtonElement;
    expect(undo.disabled).toBe(true);
    fireEvent.click(screen.getAllByRole('button')[3]);
    fireEvent.change(screen.getByRole('slider'), { target: { value: '9' } });
    ctxCalls.length = 0;
    fireEvent.mouseDown(canvas(), { clientX: 20 + 0.475 * 100, clientY: 15 + 0.475 * 200 });
    fireEvent.mouseMove(canvas(), { clientX: 20 + 0.475 * 300, clientY: 15 + 0.475 * 200 });
    fireEvent.mouseUp(canvas());
    const last = strokes().slice(-2).map(c => c.slice(1).map(n => Math.round(Number(n))));
    expect(last).toEqual([[100, 200], [300, 200]]);
    expect(ctxCalls).toContainEqual(['set:strokeStyle', '#0000FF']);
    expect(ctxCalls).toContainEqual(['set:lineWidth', 9]);
    expect(undo.disabled).toBe(false);
    fireEvent.mouseMove(canvas(), { clientX: 400, clientY: 400 });
    ctxCalls.length = 0;
    fireEvent.click(undo);
    expect(strokes()).toEqual([]);
    expect(undo.disabled).toBe(true);
  });

  it('draws with touch and with the desktop colour input; leaving the canvas ends a stroke', () => {
    render(<ImageEditorModal imageUrl={URL_} property={property} onClose={vi.fn()} />);
    loadImage();
    fit();
    fireEvent.change(document.querySelector('input[type="color"]')!, { target: { value: '#123456' } });
    fireEvent.touchStart(canvas(), { touches: [{ clientX: 20, clientY: 15 }] });
    fireEvent.touchMove(canvas(), { touches: [{ clientX: 20 + 47.5, clientY: 15 }] });
    fireEvent.touchEnd(canvas());
    fireEvent.mouseDown(canvas(), { clientX: 20, clientY: 15 });
    fireEvent.mouseLeave(canvas());
    ctxCalls.length = 0;
    fireEvent.click(screen.getAllByRole('button')[5]);
    const drawn = strokes().map(c => c.slice(1).map(n => Math.round(Number(n))));
    expect(drawn).toEqual([[0, 0], [100, 0]]);
    expect(ctxCalls).toContainEqual(['set:strokeStyle', '#123456']);
  });

  it('downloads the annotated photo', async () => {
    render(<ImageEditorModal imageUrl={URL_} property={property} onClose={vi.fn()} />);
    await act(async () => { fireEvent.click(screen.getByText('imageEditor.download')); });
    expect(m.saveImage).toHaveBeenCalledWith('data:image/png;base64,AAA', 'property-p1-annotated.png');
  });

  it('sends to the existing conversation, then Go to chat opens it', async () => {
    m.conversations = [{ id: 'c9', property: { id: 'p1' } }];
    m.upload.mockResolvedValue('https://img.example.test/up.png');
    m.send.mockResolvedValue(undefined);
    const onClose = vi.fn();
    render(<ImageEditorModal imageUrl={URL_} property={property} onClose={onClose} />);
    await act(async () => { fireEvent.click(screen.getByText('imageEditor.sendToAgent')); });
    expect(m.createConversation).not.toHaveBeenCalled();
    const file = m.upload.mock.calls[0][1] as File;
    expect([m.upload.mock.calls[0][0], file.name, file.type]).toEqual(['c9', 'annotated-image.png', 'image/png']);
    expect(m.send).toHaveBeenCalledWith('c9', { text: 'property:ui.imageEditorModal.iHaveSomeQuestionsAbout', imageUrl: 'https://img.example.test/up.png' });
    expect(screen.getByText('imageEditor.sentSuccessTitle')).toBeTruthy();
    fireEvent.click(screen.getByText('imageEditor.goToChat'));
    expect(m.setActive).toHaveBeenCalledWith('c9');
    expect(m.navigate.mock.calls[0][0]).toContain('inbox');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('starts a conversation when there is none; Close leaves the editor', async () => {
    m.createConversation.mockResolvedValue({ id: 'c1' });
    m.upload.mockResolvedValue('u');
    m.send.mockResolvedValue(undefined);
    const onClose = vi.fn();
    render(<ImageEditorModal imageUrl={URL_} property={property} onClose={onClose} />);
    await act(async () => { fireEvent.click(screen.getByText('imageEditor.sendToAgent')); });
    expect(m.createConversation).toHaveBeenCalledWith('p1');
    expect(m.add).toHaveBeenCalledWith({ id: 'c1' });
    fireEvent.click(screen.getByText('common.close'));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(m.navigate).not.toHaveBeenCalled();
    expect(screen.queryByText('imageEditor.sentSuccessTitle')).toBeNull();
  });

  it('says so when sending fails, and shows Sending… while it runs', async () => {
    m.conversations = [{ id: 'c9', property: { id: 'p1' } }];
    let finish: (v: string) => void = () => {};
    m.upload.mockReturnValueOnce(new Promise<string>(r => { finish = r; })).mockRejectedValueOnce(new Error('x'));
    m.send.mockResolvedValue(undefined);
    render(<ImageEditorModal imageUrl={URL_} property={property} onClose={vi.fn()} />);
    await act(async () => { fireEvent.click(screen.getByText('imageEditor.sendToAgent')); });
    const sending = screen.getByText('imageEditor.sending').closest('button')!;
    expect(sending.disabled).toBe(true);
    await act(async () => { finish('u'); });
    fireEvent.click(screen.getByText('common.close'));
    await act(async () => { fireEvent.click(screen.getByText('imageEditor.sendToAgent')); });
    expect(m.showAlert).toHaveBeenCalledWith({ type: 'error', title: 'common:error', message: 'imageEditor.failedToSend' });
    expect(screen.getByText('imageEditor.sendToAgent').closest('button')!.disabled).toBe(false);
  });

  it('closes from the toolbar', () => {
    const onClose = vi.fn();
    render(<ImageEditorModal imageUrl={URL_} property={property} onClose={onClose} />);
    fireEvent.click(screen.getAllByRole('button')[0]);
    expect(onClose).toHaveBeenCalled();
  });
});
