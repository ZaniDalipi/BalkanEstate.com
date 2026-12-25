/**
 * Characterization of useHowItWorksManager before its split: loading the
 * how-it-works items, the tabs, the add/edit form and what save, delete and
 * the active switch send, plus the step, FAQ and feature list editing.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { SiteContent } from '@/src/features/admin/domain/siteContent';

const api = vi.hoisted(() => ({
  getSiteContent: vi.fn(), saveSiteContent: vi.fn(), deleteSiteContent: vi.fn(), setSiteContentActive: vi.fn(),
}));
vi.mock('@/src/features/admin/data/siteContentApi', () => api);

import { useHowItWorksManager } from '@/src/features/admin/presentation/hooks/useHowItWorksManager';
import {
  convertToYouTubeEmbedUrl, isYouTubeUrl, SUBSECTIONS, CATEGORIES, CONTENT_TYPES, ICON_OPTIONS,
} from '@/src/features/admin/domain/howItWorksContent';

const video = {
  id: 'c1', key: 'intro', type: 'video', contentType: 'video', url: 'https://www.youtube.com/embed/abcdefghijk', title: 'Intro',
  section: 'how-it-works', order: 0, isActive: true, createdAt: '2026-01-01',
} as SiteContent;
const guide = {
  id: 'c2', key: 'guide', type: 'video', contentType: 'guide', url: 'placeholder', title: 'Guide', description: 'How',
  section: 'how-it-works', subsection: 'agents', category: 'messaging', order: 1, isActive: false,
  steps: [{ stepNumber: 1, title: 'a', description: '' }], faqs: [], features: ['f'], estimatedTime: '5 min', difficulty: 'medium',
  tags: ['t'], createdAt: '2026-01-02',
} as SiteContent;
const other = { ...video, id: 'c3', section: 'home' } as SiteContent;
const submit = { preventDefault: vi.fn() } as unknown as React.FormEvent;

const setup = async () => {
  // The list is a query: each test gets its own cache, without retries.
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const r = renderHook(() => useHowItWorksManager(), { wrapper });
  await waitFor(() => expect(r.result.current.isLoading).toBe(false));
  return r;
};

describe('useHowItWorksManager (characterization)', () => {
  beforeEach(() => {
    Object.values(api).forEach(f => f.mockReset());
    api.getSiteContent.mockResolvedValue([video, guide, other]);
  });
  afterEach(() => vi.restoreAllMocks());

  it('loads the how-it-works items only, and filters them by tab', async () => {
    const { result } = await setup();
    expect(result.current.content).toEqual([video, guide]);
    expect(result.current.error).toBeNull();
    act(() => result.current.setActiveTab('guide'));
    expect(result.current.filteredContent).toEqual([guide]);
    act(() => result.current.setActiveTab('faq'));
    expect(result.current.filteredContent).toEqual([]);
  });

  it('a failed load shows its message', async () => {
    api.getSiteContent.mockRejectedValue(new Error('Load failed'));
    const { result } = await setup();
    expect([result.current.error, result.current.content]).toEqual(['Load failed', []]);
  });

  it('add opens an empty form ordered after the items; edit fills it with defaults', async () => {
    const { result } = await setup();
    act(() => result.current.openAddModal());
    expect(result.current.formData).toEqual({
      key: '', type: 'video', contentType: 'video', url: '', title: '', description: '', subsection: 'getting-started',
      category: 'general', order: 2, steps: [], faqs: [], features: [], estimatedTime: '', difficulty: 'easy', tags: [],
    });
    expect([result.current.showModal, result.current.editingItem]).toEqual([true, null]);
    act(() => result.current.openEditModal(video));
    expect(result.current.formData).toEqual({
      key: 'intro', type: 'video', contentType: 'video', url: video.url, title: 'Intro', description: '', subsection: 'getting-started',
      category: 'general', order: 0, steps: [], faqs: [], features: [], estimatedTime: '', difficulty: 'easy', tags: [],
    });
    act(() => result.current.openEditModal(guide));
    expect(result.current.formData).toMatchObject({ subsection: 'agents', category: 'messaging', difficulty: 'medium', features: ['f'] });
    expect(result.current.editingItem).toBe(guide);
  });

  it('a video needs a YouTube link; saving sends the embed link and reloads', async () => {
    api.saveSiteContent.mockResolvedValue({});
    const { result } = await setup();
    act(() => result.current.openAddModal());
    act(() => result.current.setFormData(f => ({ ...f, url: 'https://vimeo.com/1', title: 'New' })));
    await act(() => result.current.handleSubmit(submit));
    expect(result.current.formError).toBeTruthy();
    expect(api.saveSiteContent).not.toHaveBeenCalled();
    act(() => result.current.setFormData(f => ({ ...f, url: 'https://youtu.be/abcdefghijk' })));
    await act(() => result.current.handleSubmit(submit));
    expect(api.saveSiteContent).toHaveBeenCalledWith(undefined, expect.objectContaining({
      section: 'how-it-works', url: 'https://www.youtube.com/embed/abcdefghijk', title: 'New', order: 2,
    }));
    expect([result.current.showModal, result.current.formError, result.current.formData.title]).toEqual([false, null, '']);
    expect(api.getSiteContent).toHaveBeenCalledTimes(2);
  });

  it('a guide saves with a placeholder link under its id; a refusal shows in the form', async () => {
    const { result } = await setup();
    act(() => result.current.openEditModal(guide));
    api.saveSiteContent.mockRejectedValueOnce(new Error('Key taken')).mockResolvedValueOnce({});
    await act(() => result.current.handleSubmit(submit));
    expect(result.current.formError).toBe('Key taken');
    expect(result.current.showModal).toBe(true);
    await act(() => result.current.handleSubmit(submit));
    expect(api.saveSiteContent).toHaveBeenLastCalledWith('c2', expect.objectContaining({ url: 'placeholder', key: 'guide' }));
  });

  it('delete asks first; delete and the active switch reload or show their error', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true);
    api.deleteSiteContent.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('No delete'));
    api.setSiteContentActive.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('No switch'));
    const { result } = await setup();
    await act(() => result.current.handleDelete('c1'));
    expect(api.deleteSiteContent).not.toHaveBeenCalled();
    expect(confirm).toHaveBeenCalledWith('Are you sure you want to delete this content?');
    await act(() => result.current.handleDelete('c1'));
    expect(api.deleteSiteContent).toHaveBeenCalledWith('c1');
    await act(() => result.current.handleDelete('c1'));
    expect(result.current.error).toBe('No delete');
    await act(() => result.current.handleToggleActive(guide));
    expect(api.setSiteContentActive).toHaveBeenCalledWith('c2', true);
    await act(() => result.current.handleToggleActive(video));
    expect(result.current.error).toBe('No switch');
  });

  it('edits the steps: add, update, move within bounds, remove and renumber', async () => {
    const { result } = await setup();
    act(() => { result.current.addStep(); result.current.addStep(); result.current.addStep(); });
    expect(result.current.formData.steps.map(s => s.stepNumber)).toEqual([1, 2, 3]);
    expect(result.current.formData.steps[0]).toEqual({ stepNumber: 1, title: '', description: '', icon: 'check', duration: '', tips: [] });
    act(() => { result.current.updateStep(0, 'title', 'A'); result.current.updateStep(2, 'title', 'C'); });
    act(() => result.current.moveStep(0, 'up'));
    act(() => result.current.moveStep(2, 'down'));
    expect(result.current.formData.steps.map(s => s.title)).toEqual(['A', '', 'C']);
    act(() => result.current.moveStep(2, 'up'));
    expect(result.current.formData.steps.map(s => [s.stepNumber, s.title])).toEqual([[1, 'A'], [2, 'C'], [3, '']]);
    act(() => result.current.removeStep(0));
    expect(result.current.formData.steps.map(s => [s.stepNumber, s.title])).toEqual([[1, 'C'], [2, '']]);
  });

  it('edits the FAQs and features', async () => {
    const { result } = await setup();
    act(() => { result.current.addFAQ(); result.current.addFAQ(); });
    act(() => result.current.updateFAQ(1, 'question', 'Q2'));
    expect(result.current.formData.faqs).toEqual([{ question: '', answer: '', order: 0 }, { question: 'Q2', answer: '', order: 1 }]);
    act(() => result.current.removeFAQ(0));
    expect(result.current.formData.faqs).toEqual([{ question: 'Q2', answer: '', order: 0 }]);
    act(() => { result.current.addFeature(); result.current.addFeature(); });
    act(() => result.current.updateFeature(1, 'x'));
    act(() => result.current.removeFeature(0));
    expect(result.current.formData.features).toEqual(['x']);
  });

  it('turns YouTube links into embed links and keeps the option tables', () => {
    expect([
      'https://www.youtube.com/watch?v=abcdefghijk', 'https://youtu.be/abcdefghijk', 'https://youtube.com/shorts/abcdefghijk',
      'https://youtube.com/live/abcdefghijk', ' https://www.youtube.com/embed/abcdefghijk ', 'https://vimeo.com/1', '',
    ].map(convertToYouTubeEmbedUrl)).toEqual([
      'https://www.youtube.com/embed/abcdefghijk', 'https://www.youtube.com/embed/abcdefghijk', 'https://www.youtube.com/embed/abcdefghijk',
      'https://www.youtube.com/embed/abcdefghijk', 'https://www.youtube.com/embed/abcdefghijk', 'https://vimeo.com/1', '',
    ]);
    expect([isYouTubeUrl('https://youtu.be/x'), isYouTubeUrl('https://vimeo.com'), isYouTubeUrl('')]).toEqual([true, false, false]);
    expect([SUBSECTIONS.length, CATEGORIES.length, CONTENT_TYPES.length, ICON_OPTIONS.length]).toEqual([6, 13, 4, 12]);
  });
});
