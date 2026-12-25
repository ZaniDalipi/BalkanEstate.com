/**
 * Characterization of the admin article form before its split: the markup of
 * a new article, a loaded one and the preview (snapshots), loading and its
 * failure, HTML source mode, the toolbar commands, the cover and inline image
 * uploads, tags, country, category, fit and featured, and what saving sends.
 * The shared test i18n renders translation keys.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render as rtlRender, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const m = vi.hoisted(() => ({ get: vi.fn(), save: vi.fn(), uploadImage: vi.fn(), exec: vi.fn() }));
vi.mock('@/src/features/blog/data/adminArticlesApi', async (orig) => ({
  ...(await orig<object>()),
  adminArticlesApi: { get: m.get, save: m.save, uploadImage: m.uploadImage },
}));
vi.mock('@/shared/utils/imageConversion', () => ({ convertToUploadableImage: async (f: File) => f }));

import ArticleManagerForm from '@/src/features/blog/presentation/admin/ArticleManagerForm';

const BODY = '<p>This article body is long enough to pass the fifty character check.</p>';
const stored = {
  _id: 'a1', title: 'Buying in Budva', excerpt: 'What to know before you buy.', content: BODY, category: 'market',
  country: 'Montenegro', countryCode: 'ME', tags: ['budva', 'coast'], coverImageUrl: 'https://img.example.test/c.jpg',
  coverImagePublicId: 'c1', coverImageFit: 'contain', status: 'published', isFeatured: true,
};
const FULL_PAGE = '<!DOCTYPE html><html><head><style>h1{color:red}</style></head><body><h1>A full page with its own styles and enough words to be saved</h1></body></html>';

// In case the form reads a query cache: each render its own, no retries.
const render = (ui: React.ReactElement) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return rtlRender(ui, { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
};
const editor = (c: HTMLElement) => c.querySelector('[contenteditable]') as HTMLDivElement;
const type = (c: HTMLElement, html: string) => { editor(c).innerHTML = html; fireEvent.input(editor(c)); };
const tool = (title: string) => fireEvent.mouseDown(screen.getByTitle(`admin:ui.articleManagerForm.${title}`));
const fill = (title: string, excerpt: string) => {
  fireEvent.change(screen.getByPlaceholderText('admin:ui.articleManagerForm.articleTitle'), { target: { value: title } });
  fireEvent.change(screen.getByPlaceholderText('admin:ui.articleManagerForm.writeAShortExcerptShown'), { target: { value: excerpt } });
};
const openStored = async (article: object = stored) => {
  m.get.mockResolvedValueOnce({ article });
  const onClose = vi.fn();
  const view = render(<ArticleManagerForm articleId="a1" onClose={onClose} />);
  expect(screen.getByText('admin:ui.articleManagerForm.loadingArticle')).toBeTruthy();
  await screen.findByText('admin:ui.articleManagerForm.editArticle');
  return { ...view, onClose };
};

describe('ArticleManagerForm (characterization)', () => {
  beforeEach(() => {
    Object.values(m).forEach(f => f.mockReset());
    m.save.mockResolvedValue({ article: {} });
    m.uploadImage.mockResolvedValue({ url: 'https://img.example.test/up.jpg', publicId: 'up1' });
    document.execCommand = m.exec as unknown as typeof document.execCommand;
  });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

  it('a new article: the write view', () => {
    const { container } = render(<ArticleManagerForm articleId={null} onClose={vi.fn()} />);
    expect(m.get).not.toHaveBeenCalled();
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('an existing article loads, then fills the form and the editor', async () => {
    const { container } = await openStored();
    expect(m.get).toHaveBeenCalledWith('a1');
    expect(editor(container).innerHTML).toBe(BODY);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('a failed load says so over an empty form', async () => {
    m.get.mockRejectedValueOnce(new Error('down'));
    render(<ArticleManagerForm articleId="a1" onClose={vi.fn()} />);
    await screen.findByText('admin:ui.articleManagerForm.failedToLoadArticleFor');
    expect((screen.getByPlaceholderText('admin:ui.articleManagerForm.articleTitle') as HTMLTextAreaElement).value).toBe('');
  });

  it('the preview shows the cover, country, category, title, excerpt, tags and body', async () => {
    const { container } = await openStored();
    fireEvent.click(screen.getByText('Preview'));
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('a full HTML page opens in source mode, with the page previewed in a frame', async () => {
    const { container } = await openStored({ ...stored, content: FULL_PAGE });
    expect(screen.getByText('admin:ui.articleManagerForm.htmlSourceMode')).toBeTruthy();
    expect((container.querySelector('textarea.font-mono') as HTMLTextAreaElement).value).toBe(FULL_PAGE);
    expect(editor(container)).toBeNull();
    fireEvent.click(screen.getByText('Preview'));
    expect(container.querySelector('iframe')?.getAttribute('srcdoc')).toBe(FULL_PAGE);
  });

  it('switching to source mode carries the editor HTML; back again leaves the editor as it is', async () => {
    const { container } = render(<ArticleManagerForm articleId={null} onClose={vi.fn()} />);
    type(container, '<p>Typed</p>');
    tool('switchToHtmlSourceMode');
    const source = container.querySelector('textarea.font-mono') as HTMLTextAreaElement;
    expect(source.value).toBe('<p>Typed</p>');
    fireEvent.change(source, { target: { value: '<p>Edited</p>' } });
    tool('switchToVisualEditor');
    expect(editor(container).innerHTML).toBe('');
    fireEvent.click(screen.getByText('Preview'));
    expect(container.innerHTML).toContain('<p>Typed</p>');
  });

  it('coming back from the preview leaves the editor as it is', async () => {
    const { container } = render(<ArticleManagerForm articleId={null} onClose={vi.fn()} />);
    type(container, '<p>Typed</p>');
    fireEvent.click(screen.getByText('Preview'));
    fireEvent.click(screen.getByText('Write'));
    expect(editor(container).innerHTML).toBe('');
  });

  it('the toolbar runs the editing commands', () => {
    vi.spyOn(window, 'prompt').mockReturnValueOnce('https://example.test').mockReturnValueOnce(null);
    render(<ArticleManagerForm articleId={null} onClose={vi.fn()} />);
    ['boldCtrlB', 'italicCtrlI', 'underlineCtrlU', 'strikethrough', 'heading1', 'heading2', 'heading3', 'paragraph',
      'bulletList', 'numberedList', 'blockquote', 'insertLink', 'insertLink', 'horizontalRule', 'clearFormatting'].forEach(tool);
    expect(m.exec.mock.calls).toEqual([
      ['bold', false, undefined], ['italic', false, undefined], ['underline', false, undefined], ['strikeThrough', false, undefined],
      ['formatBlock', false, 'h1'], ['formatBlock', false, 'h2'], ['formatBlock', false, 'h3'], ['formatBlock', false, 'p'],
      ['insertUnorderedList', false, undefined], ['insertOrderedList', false, undefined], ['formatBlock', false, 'blockquote'],
      ['createLink', false, 'https://example.test'], ['insertHorizontalRule', false, undefined], ['removeFormat', false, undefined],
    ]);
  });

  it('an inline image is uploaded and inserted where the cursor was', async () => {
    m.uploadImage.mockResolvedValueOnce({ url: 'https://img.example.test/in.jpg', publicId: 'in1' }).mockRejectedValueOnce(new Error('x'));
    const { container } = render(<ArticleManagerForm articleId={null} onClose={vi.fn()} />);
    const file = new File(['x'], 'a.png', { type: 'image/png' });
    const input = container.querySelectorAll('input[type="file"]')[1] as HTMLInputElement;
    await act(async () => { fireEvent.change(input, { target: { files: [file] } }); });
    expect(m.uploadImage).toHaveBeenCalledWith(file);
    expect(m.exec).toHaveBeenCalledWith('insertHTML', false, '<img src="https://img.example.test/in.jpg" alt="" style="max-width:100%;border-radius:8px;margin:12px 0;" />');
    await act(async () => { fireEvent.change(input, { target: { files: [file] } }); });
    expect(screen.getByText('admin:ui.articleManagerForm.inlineImageUploadFailed')).toBeTruthy();
  });

  it('the cover is uploaded, shown, and can be taken away; a failed upload says so', async () => {
    m.uploadImage.mockResolvedValueOnce({ url: 'https://img.example.test/cv.jpg', publicId: 'cv1' }).mockRejectedValueOnce(new Error('x'));
    const { container } = render(<ArticleManagerForm articleId={null} onClose={vi.fn()} />);
    const file = new File(['x'], 'c.png', { type: 'image/png' });
    const input = () => container.querySelectorAll('input[type="file"]')[0] as HTMLInputElement;
    await act(async () => { fireEvent.change(input(), { target: { files: [file] } }); });
    expect((screen.getByAltText('admin:ui.articleManagerForm.cover') as HTMLImageElement).src).toBe('https://img.example.test/cv.jpg');
    expect((container.querySelector('input[type="url"]') as HTMLInputElement).value).toBe('https://img.example.test/cv.jpg');
    fireEvent.click(screen.getByText('×'));
    expect(screen.queryByAltText('admin:ui.articleManagerForm.cover')).toBeNull();
    await act(async () => { fireEvent.change(input(), { target: { files: [file] } }); });
    expect(screen.getByText('admin:ui.articleManagerForm.coverImageUploadFailed')).toBeTruthy();
  });

  it('tags: Enter, comma and leaving the field add a cleaned tag once; Backspace takes the last', () => {
    render(<ArticleManagerForm articleId={null} onClose={vi.fn()} />);
    const input = screen.getByPlaceholderText('admin:ui.articleManagerForm.typeTagPressEnter');
    const add = (value: string, key = 'Enter') => { fireEvent.change(input, { target: { value } }); fireEvent.keyDown(input, { key }); };
    add('Sea View!'); add('coast', ','); add('coast'); add('x');
    fireEvent.change(input, { target: { value: 'Old Town' } }); fireEvent.blur(input);
    expect(screen.getAllByText(/^#/).map(e => e.textContent)).toEqual(['#sea-view×', '#coast×', '#old-town×']);
    expect(screen.getByText(/17 remaining/)).toBeTruthy();
    fireEvent.keyDown(input, { key: 'Backspace' });
    fireEvent.click(screen.getAllByText('×')[0]);
    expect(screen.getAllByText(/^#/).map(e => e.textContent)).toEqual(['#coast×']);
  });

  it('checks the fields before saving', async () => {
    const { container } = render(<ArticleManagerForm articleId={null} onClose={vi.fn()} />);
    fireEvent.change(container.querySelector('input[type="url"]')!, { target: { value: 'not a url' } });
    fireEvent.click(screen.getByText('admin:ui.articleManagerForm.saveDraft'));
    expect(screen.getByText('Title is required.')).toBeTruthy();
    expect(screen.getByText('Excerpt is required.')).toBeTruthy();
    expect(screen.getByText('Article body cannot be empty.')).toBeTruthy();
    expect(screen.getByText('Cover image URL is not valid.')).toBeTruthy();
    expect(screen.getByText('admin:ui.articleManagerForm.pleaseFixTheHighlightedFields')).toBeTruthy();
    fill('Shor', 'Too short');
    type(container, '<style>p{}</style><p>Only a few words&nbsp;here</p>');
    fireEvent.click(screen.getByText('admin:ui.articleManagerForm.publish'));
    expect(screen.getByText('Title must be at least 5 characters.')).toBeTruthy();
    expect(screen.getByText('Excerpt must be at least 10 characters.')).toBeTruthy();
    expect(screen.getByText('Article body must be at least 50 characters.')).toBeTruthy();
    expect(m.save).not.toHaveBeenCalled();
  });

  it('a new article saves what was chosen, shows Saved, and closes after 800 ms', async () => {
    const onClose = vi.fn();
    const { container } = render(<ArticleManagerForm articleId={null} onClose={onClose} />);
    fill('  A new guide  ', '  The excerpt text  ');
    type(container, BODY);
    fireEvent.click(screen.getByText('admin:lists.articleCategories.lifestyle'));
    fireEvent.change(container.querySelector('select')!, { target: { value: 'Montenegro' } });
    expect(screen.getByText('ME')).toBeTruthy();
    fireEvent.click(screen.getByText('admin:ui.articleManagerForm.fillStretch'));
    fireEvent.click(container.querySelector('aside button.rounded-full')!);
    await act(async () => { fireEvent.click(screen.getByText('admin:ui.articleManagerForm.publish')); });
    expect(m.save).toHaveBeenCalledWith(null, {
      title: 'A new guide', excerpt: 'The excerpt text', content: BODY, category: 'lifestyle', tags: [], country: 'Montenegro',
      countryCode: 'ME', coverImageUrl: undefined, coverImagePublicId: undefined, coverImageFit: 'fill', status: 'published', isFeatured: true,
    });
    expect(screen.getByText('admin:ui.articleManagerForm.saved')).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1), { timeout: 1500 });
  });

  it('an existing article saves under its id; a draft save keeps the content in source mode', async () => {
    await openStored({ ...stored, content: FULL_PAGE });
    await act(async () => { fireEvent.click(screen.getByText('admin:ui.articleManagerForm.saveDraft')); });
    expect(m.save).toHaveBeenCalledWith('a1', expect.objectContaining({ content: FULL_PAGE, status: 'draft', tags: ['budva', 'coast'], coverImagePublicId: 'c1', coverImageFit: 'contain', isFeatured: true }));
  });

  it('a failed save shows the server message, or the error, or a general line', async () => {
    const { container } = await openStored();
    fill('Buying in Budva', 'What to know before you buy.');
    m.save.mockRejectedValueOnce({ statusCode: 400, details: { message: 'Slug taken' } })
      .mockRejectedValueOnce({ statusCode: 500, details: {} })
      .mockRejectedValueOnce(new Error('Network down'))
      .mockRejectedValueOnce('odd');
    const update = () => act(async () => { fireEvent.click(screen.getByText('admin:ui.articleManagerForm.update')); });
    await update();
    expect(screen.getByText('Slug taken')).toBeTruthy();
    await update();
    expect(screen.getByText('Failed to save article')).toBeTruthy();
    await update();
    expect(screen.getByText('Network down')).toBeTruthy();
    await update();
    expect(screen.getByText('Error saving article')).toBeTruthy();
    expect(editor(container).innerHTML).toBe(BODY);
  });
});
