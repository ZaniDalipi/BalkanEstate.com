import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AchievementsSection } from '.';
import { documentAddress } from './api/achievementApi';
import type { Achievement } from './types';
import { checkAchievementForm, formOf, inputOf } from './utils/achievementForm';
import { prepareCertificate } from './utils/certificateFile';

const { api, confirm } = vi.hoisted(() => ({ api: { apiRequest: vi.fn(), uploadRequest: vi.fn() }, confirm: vi.fn() }));
vi.mock('@/src/shared/api', async (original) => ({ ...(await original<object>()), ...api }));
vi.mock('@/src/shared/hooks/useConfirmation', () => ({ useConfirmation: () => ({ confirm }) }));
vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({
    i18n: { language: 'en' },
    t: (key: string, fallback?: string | { defaultValue?: string }, values: Record<string, unknown> = {}) => {
      const all = typeof fallback === 'object' ? fallback as Record<string, unknown> : values;
      return String((typeof fallback === 'object' ? fallback.defaultValue : fallback) ?? key).replace(/{{(\w+)}}/g, (_, name: string) => String(all[name]));
    },
  }),
}));

const owner = { kind: 'agency', id: 'a1' } as const;
const award: Achievement = { id: 'ach_1', type: 'award', title: 'Agency of the year', issuingOrganization: 'Chamber', dateReceived: '2024-05-03T00:00:00.000Z', hasFile: true, isVerified: false };
const pdf = (name = 'award.pdf', type = 'application/pdf', size = 20) => {
  const file = new File(['%PDF-1.4'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};
const show = (stored: Achievement[], canEdit = true) => {
  api.apiRequest.mockResolvedValueOnce({ achievements: stored });
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AchievementsSection owner={owner} canEdit={canEdit} />
    </QueryClientProvider>,
  );
};
const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const openForm = async () => {
  const add = screen.getByRole('button', { name: 'Add Achievement' });
  await waitFor(() => expect(add).toBeEnabled());
  fireEvent.click(add);
  return screen.getByRole('dialog', { name: 'Add Achievement' });
};
const send = (dialog: HTMLElement, name = 'Add Achievement') => fireEvent.submit(within(dialog).getByRole('button', { name }).closest('[role=dialog]')!.querySelector('form')!);
const fill = () => {
  type('Title *', 'Agency of the year');
  type('Issuing Organization *', 'Chamber');
  type('Date Received *', '03/05/2024');
};
const choose = (file: File) => fireEvent.change(screen.getByTestId('certificate-file'), { target: { files: [file] } });

beforeEach(() => { api.apiRequest.mockReset(); api.uploadRequest.mockReset(); confirm.mockReset(); });

describe('adding an achievement', () => {
  it('sends it with the certificate, and shows it with a link to the certificate', async () => {
    show([]);
    const dialog = await openForm();
    fill();
    choose(pdf());
    expect(await screen.findByText('award.pdf')).toBeInTheDocument();
    api.uploadRequest.mockResolvedValueOnce({ achievements: [award] });
    send(dialog);
    expect(await screen.findByText('Saved. Visitors see it on the page now.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const [address, form, , method] = api.uploadRequest.mock.calls[0] as [string, FormData, number, string];
    expect([address, method]).toEqual(['/achievements/agency/a1', 'POST']);
    expect((form.get('document') as File).name).toBe('award.pdf');
    expect([form.get('title'), form.get('dateReceived'), form.get('type')]).toEqual(['Agency of the year', '2024-05-03', 'award']);
    expect(screen.getByRole('link', { name: 'View Document' })).toHaveAttribute('href', expect.stringMatching(/\/achievements\/document\/agency\/a1\/ach_1$/));
  });

  it('says next to each field what is missing, and sends nothing', async () => {
    show([]);
    send(await openForm());
    expect(screen.getAllByText('This field is required')).toHaveLength(3);
    expect(api.uploadRequest).not.toHaveBeenCalled();
  });

  it('refuses a Word file with the reason, and takes a photo after that', async () => {
    show([]);
    await openForm();
    choose(pdf('award.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a PDF or a photo');
    choose(pdf('award.png', 'image/png'));
    expect(await screen.findByText('award.png')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keeps the form and what was typed when saving fails', async () => {
    show([]);
    const dialog = await openForm();
    fill();
    api.uploadRequest.mockRejectedValueOnce(Object.assign(new Error('x'), { statusCode: 500 }));
    send(dialog);
    expect(await screen.findByRole('alert')).toHaveTextContent('It was not saved.');
    expect(screen.getByLabelText('Title *')).toHaveValue('Agency of the year');
    api.uploadRequest.mockRejectedValueOnce(Object.assign(new Error('x'), { statusCode: 422, code: 'FILE_REFUSED' }));
    send(dialog);
    expect(await screen.findByText(/This file could not be accepted/)).toBeInTheDocument();
  });

  it('does not submit the form it was opened from', async () => {
    const outer = vi.fn((e: React.FormEvent) => e.preventDefault());
    api.apiRequest.mockResolvedValueOnce({ achievements: [] });
    render(<QueryClientProvider client={new QueryClient()}><form onSubmit={outer}><AchievementsSection owner={owner} canEdit /></form></QueryClientProvider>);
    send(await openForm());
    expect(outer).not.toHaveBeenCalled();
  });
});

describe('changing and removing', () => {
  it('changes one, and only mentions the document when that changed', async () => {
    show([award]);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit: Agency of the year' }));
    expect(screen.getByLabelText('Date Received *')).toHaveValue('03/05/2024');
    type('Title *', 'Best agency');
    api.uploadRequest.mockResolvedValue({ achievements: [{ ...award, title: 'Best agency' }] });
    send(screen.getByRole('dialog'), 'Save Changes');
    expect(await screen.findByText('Best agency')).toBeInTheDocument();
    expect(api.uploadRequest.mock.calls[0]).toEqual(['/achievements/agency/a1/ach_1', expect.any(FormData), 0, 'PUT']);
    expect((api.uploadRequest.mock.calls[0][1] as FormData).has('documentUrl')).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Edit: Best agency' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove the certificate' }));
    send(screen.getByRole('dialog'), 'Save Changes');
    await waitFor(() => expect(api.uploadRequest).toHaveBeenCalledTimes(2));
    expect((api.uploadRequest.mock.calls[1][1] as FormData).get('documentUrl')).toBe('');
  });

  it('asks before it removes one', async () => {
    show([award]);
    const remove = await screen.findByRole('button', { name: 'Delete: Agency of the year' });
    confirm.mockResolvedValueOnce(false);
    fireEvent.click(remove);
    await waitFor(() => expect(confirm).toHaveBeenCalled());
    expect(api.apiRequest).toHaveBeenCalledTimes(1);
    confirm.mockResolvedValueOnce(true);
    api.apiRequest.mockResolvedValueOnce({ achievements: [] });
    fireEvent.click(remove);
    expect(await screen.findByText('Removed.')).toBeInTheDocument();
    expect(screen.queryByText('Agency of the year')).not.toBeInTheDocument();
  });
});

describe('what others see', () => {
  it('a visitor sees the achievements without any buttons', async () => {
    show([award], false);
    expect(await screen.findByText('Agency of the year')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('nothing at all while there are none; the owner can try again when they could not be loaded', async () => {
    const { container, unmount } = show([], false);
    await waitFor(() => expect(api.apiRequest).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
    unmount();
    api.apiRequest.mockReset().mockRejectedValueOnce(new Error('offline'));
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><AchievementsSection owner={owner} canEdit /></QueryClientProvider>);
    api.apiRequest.mockResolvedValueOnce({ achievements: [award] });
    fireEvent.click(await screen.findByRole('button', { name: 'Try Again' }));
    expect(await screen.findByText('Agency of the year')).toBeInTheDocument();
  });
});

describe('the rules', () => {
  const good = { ...formOf(), title: 'Best agency', issuingOrganization: 'Chamber', dateReceived: '03/05/2024' };
  const today = new Date(2026, 0, 10);
  const wrong = (change: Partial<typeof good>) => checkAchievementForm({ ...good, ...change }, today).map(([field, check]) => [field, check.code]);

  it('checks lengths, dates and the link', () => {
    expect(wrong({})).toEqual([]);
    expect(wrong({ title: 'ab' })).toEqual([['title', 'minLength']]);
    expect(wrong({ dateReceived: '11/01/2026' })).toEqual([['dateReceived', 'dateTooLate']]);
    expect(wrong({ dateReceived: '31/02/2025' })).toEqual([['dateReceived', 'dateNotReal']]);
    expect(wrong({ expiryDate: '03/05/2024' })).toEqual([['expiryDate', 'dateTooEarly']]);
    expect(wrong({ expiryDate: '04/05/2024', documentUrl: 'chamber.org/award' })).toEqual([]);
    expect(wrong({ documentUrl: 'javascript:alert(1)' })).toEqual([['documentUrl', 'webAddress']]);
    expect(inputOf(good, false)).toMatchObject({ dateReceived: '2024-05-03', expiryDate: '' });
  });

  it('reads the kind of a file from its name when the device leaves it out, and refuses what is too large or empty', async () => {
    const named = await prepareCertificate(pdf('Award.PDF', ''));
    expect(named.ok && named.file.type).toBe('application/pdf');
    expect(await prepareCertificate(pdf('a.pdf', 'application/pdf', 11 * 1024 * 1024))).toEqual({ ok: false, reason: 'size' });
    expect(await prepareCertificate(pdf('a.pdf', 'application/pdf', 0))).toEqual({ ok: false, reason: 'empty' });
    expect(documentAddress(owner, { id: 'x', documentUrl: 'chamber.org' })).toBe('https://chamber.org/');
  });
});
