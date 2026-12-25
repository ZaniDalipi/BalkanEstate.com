/**
 * Characterization of the achievements section before its split: the
 * markup of an owner's medal list, a visitor's, both empty states and the
 * add and edit dialogs (snapshots); newest first; expired and verified
 * medals; the owner controls only with their handlers; the form checks and
 * their messages, cleared as the field is typed in; the payload sent on add
 * and on edit; the submit error; the busy states; and closing the dialog.
 * The shared test i18n renders translation keys.
 */
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import AchievementsSection, { type Achievement } from '@/src/features/achievements/presentation/components/AchievementsSection';

const a = (over: Partial<Achievement>): Achievement => ({
  id: 'x', type: 'award', title: 'Top Agent', issuingOrganization: 'Realtors Guild', dateReceived: '2022-06-15T12:00:00Z',
  isVerified: false, createdAt: '2022-06-16T12:00:00Z', ...over,
});
const list: Achievement[] = [
  a({ id: 'old', type: 'membership', title: 'Member', issuingOrganization: 'Balkan Brokers', dateReceived: '2019-02-01T12:00:00Z' }),
  a({ id: 'new', type: 'certification', title: 'Certified Valuer', dateReceived: '2024-05-10T12:00:00Z', expiryDate: '2099-05-10T12:00:00Z',
    description: 'Residential valuation', documentUrl: 'https://docs.example.test/cert.pdf', isVerified: true }),
  a({ id: 'mid', type: 'milestone', title: '100 Sales', dateReceived: '2021-01-01T12:00:00Z', expiryDate: '2001-01-01T12:00:00Z' }),
];

const owner = (over: Partial<React.ComponentProps<typeof AchievementsSection>> = {}) => {
  const props = { achievements: list, isOwner: true, entityType: 'agent' as const, className: 'wrap',
    onAdd: vi.fn().mockResolvedValue(undefined), onEdit: vi.fn().mockResolvedValue(undefined), onDelete: vi.fn().mockResolvedValue(undefined), ...over };
  return { props, ...render(<AchievementsSection {...props} />) };
};
const field = (placeholder: string) => screen.getByPlaceholderText(placeholder) as HTMLInputElement;
const type = (placeholder: string, value: string) => fireEvent.change(field(placeholder), { target: { value } });
const submit = () => fireEvent.submit(document.querySelector('form')!);
const fill = () => {
  type('common:achievements.form.titlePlaceholder', '  Best Newcomer  ');
  type('common:achievements.form.organizationPlaceholder', ' Tirana Board ');
  fireEvent.change(screen.getAllByPlaceholderText('common:ui.achievementsSection.ddMmYyyy')[0], { target: { value: '01032023' } });
};

afterEach(() => vi.restoreAllMocks());

describe('AchievementsSection (characterization)', () => {
  it('an owner’s and a visitor’s medals, newest first, and both empty states', () => {
    const { container, rerender, props } = owner();
    expect(container.innerHTML).toMatchSnapshot();
    expect([...container.querySelectorAll('.group p.leading-tight')].map(p => p.textContent))
      .toEqual(['Certified Valuer', '100 Sales', 'Member']);
    expect(screen.getAllByText('YEAR 2024')).toHaveLength(1);
    expect(screen.getByText('common:ui.achievementsSection.expired')).toBeTruthy();
    expect(screen.getAllByTitle('common:achievements.verified')).toHaveLength(1);
    rerender(<AchievementsSection achievements={list} entityType="agency" />);
    expect(container.innerHTML).toMatchSnapshot();
    expect(screen.queryByTitle('common:edit')).toBeNull();
    rerender(<AchievementsSection {...props} achievements={[]} />);
    expect(container.innerHTML).toMatchSnapshot();
    rerender(<AchievementsSection achievements={[]} entityType="agent" />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('shows each owner control only with its handler', () => {
    const { rerender, props } = owner({ onDelete: undefined });
    expect(screen.getAllByTitle('common:edit')).toHaveLength(3);
    expect(screen.queryByTitle('common:delete')).toBeNull();
    rerender(<AchievementsSection {...props} onDelete={undefined} onEdit={undefined} onAdd={undefined} />);
    expect(screen.queryByTitle('common:edit')).toBeNull();
    expect(screen.queryByText('common:achievements.add')).toBeNull();
    rerender(<AchievementsSection {...props} achievements={[]} onAdd={undefined} />);
    expect(screen.queryByText('common:achievements.addFirst')).toBeNull();
  });

  it('the add dialog: checks, messages cleared as typed, then the payload', async () => {
    const { container, props } = owner();
    fireEvent.click(screen.getByText('common:achievements.add'));
    expect(container.innerHTML).toMatchSnapshot();
    submit();
    expect(screen.getAllByRole('alert').map(e => e.textContent)).toEqual(['Title is required', 'Issuing organization is required', 'Date received is required']);
    type('common:achievements.form.titlePlaceholder', 'ab');
    expect(screen.queryByText('Title is required')).toBeNull();
    type('common:achievements.form.organizationPlaceholder', 'x');
    const [received, expiry] = screen.getAllByPlaceholderText('common:ui.achievementsSection.ddMmYyyy') as HTMLInputElement[];
    fireEvent.change(received, { target: { value: '1505' } });
    expect(received.value).toBe('15/05');
    fireEvent.change(expiry, { target: { value: '01012020' } });
    type('https://...', 'ftp://x');
    submit();
    expect(screen.getAllByRole('alert').map(e => e.textContent)).toEqual([
      'Title must be at least 3 characters', 'Organization name must be at least 2 characters', 'Use DD/MM/YYYY format (e.g. 27/03/2026)',
      'Must be a valid URL starting with http:// or https://',
    ]);
    fill();
    type('https://...', '');
    submit();
    expect(screen.getByRole('alert').textContent).toBe('Expiry date must be after the received date');
    fireEvent.change(expiry, { target: { value: '' } });
    expect(screen.queryByRole('alert')).toBeNull();
    type('common:achievements.form.titlePlaceholder', 'x'.repeat(121));
    submit();
    expect(screen.getByRole('alert').textContent).toBe('Title must be under 120 characters');
    type('common:achievements.form.titlePlaceholder', '  Best Newcomer  ');
    fireEvent.click(screen.getByText('common:achievements.types.recognition'));
    fireEvent.change(screen.getByPlaceholderText('common:achievements.form.descriptionPlaceholder'), { target: { value: '  ' } });
    submit();
    await waitFor(() => expect(props.onAdd).toHaveBeenCalledTimes(1));
    expect(props.onAdd).toHaveBeenCalledWith({
      type: 'recognition', title: 'Best Newcomer', description: undefined, dateReceived: new Date('2023-03-01'), expiryDate: undefined,
      issuingOrganization: 'Tirana Board', documentUrl: undefined,
    });
    await waitFor(() => expect(document.querySelector('form')).toBeNull());
  });

  it('the edit dialog opens filled in and sends the changes for that medal', async () => {
    const { container, props } = owner();
    fireEvent.click(screen.getAllByTitle('common:edit')[0]);
    expect(container.querySelector('.fixed')!.outerHTML).toMatchSnapshot();
    expect(field('common:achievements.form.titlePlaceholder').value).toBe('Certified Valuer');
    expect((screen.getAllByPlaceholderText('common:ui.achievementsSection.ddMmYyyy') as HTMLInputElement[]).map(i => i.value)).toEqual(['10/05/2024', '10/05/2099']);
    type('https://...', ' https://docs.example.test/v2.pdf ');
    fireEvent.click(screen.getByText('common:saveChanges'));
    await waitFor(() => expect(props.onEdit).toHaveBeenCalledTimes(1));
    expect(props.onEdit).toHaveBeenCalledWith('new', {
      type: 'certification', title: 'Certified Valuer', description: 'Residential valuation', dateReceived: new Date('2024-05-10'),
      expiryDate: new Date('2099-05-10'), issuingOrganization: 'Realtors Guild', documentUrl: 'https://docs.example.test/v2.pdf',
    });
    expect(props.onAdd).not.toHaveBeenCalled();
  });

  it('shows the saving state, then the error (or a fallback) and clears it as the title is typed', async () => {
    let reject!: (e: unknown) => void;
    const { props } = owner({ onAdd: vi.fn(() => new Promise<void>((_, r) => { reject = r; })) });
    fireEvent.click(screen.getByText('common:achievements.add'));
    fill();
    submit();
    await waitFor(() => expect(screen.getByText('common:saving')).toBeTruthy());
    expect((screen.getByText('common:saving').closest('button') as HTMLButtonElement).disabled).toBe(true);
    await act(async () => { reject(new Error('Server says no')); });
    expect(screen.getByRole('alert').textContent).toBe('Server says no');
    type('common:achievements.form.titlePlaceholder', 'Best Newcomer!');
    expect(screen.queryByRole('alert')).toBeNull();
    vi.mocked(props.onAdd).mockRejectedValueOnce('nope');
    submit();
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Something went wrong. Please try again.'));
  });

  it('closes by the backdrop, the X and Cancel, emptying the form', () => {
    owner();
    const open = () => fireEvent.click(screen.getByText('common:achievements.add'));
    open();
    type('common:achievements.form.titlePlaceholder', 'Draft');
    fireEvent.click(document.querySelector('.fixed > .absolute')!);
    expect(document.querySelector('form')).toBeNull();
    open();
    expect(field('common:achievements.form.titlePlaceholder').value).toBe('');
    fireEvent.click(screen.getByText('common:cancel'));
    open();
    fireEvent.click(screen.getByText('common:achievements.addTitle').nextElementSibling!);
    expect(document.querySelector('form')).toBeNull();
  });

  it('deletes with a spinner on that medal, keeping it when the delete fails', async () => {
    let fail!: (e: unknown) => void;
    const { props } = owner({ onDelete: vi.fn(() => new Promise<void>((_, r) => { fail = r; })) });
    const del = screen.getAllByTitle('common:delete')[1];
    fireEvent.click(del);
    expect(props.onDelete).toHaveBeenCalledWith('mid');
    expect((del as HTMLButtonElement).disabled).toBe(true);
    expect(del.querySelector('.animate-spin')).toBeTruthy();
    await act(async () => { fail(new Error('x')); });
    expect((del as HTMLButtonElement).disabled).toBe(false);
    expect(screen.getByText('100 Sales')).toBeTruthy();
  });
});
