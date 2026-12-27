/** Asking an agent for a consultation, as a visitor does it. */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Agent } from '@/types';

const createConversation = vi.fn();
const sendMessage = vi.fn();
const navigate = vi.fn();
const dispatch = vi.fn();

vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({ t: (key: string, fallback?: string | { defaultValue?: string }) => (typeof fallback === 'string' ? fallback : fallback?.defaultValue ?? key) }),
}));
vi.mock('@/context/AppContext', () => ({ useAppContext: () => ({ state: { currentUser: { id: 'me' } }, dispatch, createConversation }) }));
vi.mock('@/src/features/conversations', () => ({ sendMessage: (...args: unknown[]) => sendMessage(...args) }));
vi.mock('@/src/app/router/navigation', () => ({ navigate: (...args: unknown[]) => navigate(...args) }));

const { default: ConsultationDialog } = await import('../presentation/components/consultation/ConsultationDialog');

const agent = { id: 'a1', userId: 'u1', name: 'Ana Agent' } as Agent;
const onClose = vi.fn();

const open = (ownProfile = false) => render(
  // As on the agent's page, where the entrance animation leaves a transform behind
  <div data-testid="column" style={{ transform: 'translateY(0)' }}><ConsultationDialog agent={agent} ownProfile={ownProfile} onClose={onClose} /></div>,
);
const send = () => fireEvent.click(screen.getByRole('button', { name: 'Schedule Consultation' }));
const choose = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const date = () => screen.getByLabelText(/^Preferred Date \*/);
/** The last day of next month: always ahead, and within what can be chosen. */
const pickDate = () => {
  fireEvent.click(date());
  fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
  const days = screen.getAllByRole('button', { name: /\d{2}\/\d{2}\/\d{4}/ }).filter((day) => day !== date());
  fireEvent.click(days[days.length - 1]);
};
const fill = () => {
  pickDate();
  choose('Preferred Time *', '10:00');
  choose('Topic *', 'selling');
};

beforeEach(() => {
  vi.clearAllMocks();
  createConversation.mockResolvedValue({ id: 'c1' });
  sendMessage.mockResolvedValue({});
});

describe('ConsultationDialog', () => {
  it('opens over the whole page, not inside the column that opened it', () => {
    open();
    const dialog = screen.getByRole('dialog', { name: 'Schedule Consultation' });
    expect(within(screen.getByTestId('column')).queryByRole('dialog')).not.toBeInTheDocument();
    expect(dialog.parentElement?.parentElement).toBe(document.body);
  });

  it('gives the reason under each missing field and sends nothing', async () => {
    open();
    send();
    expect(await screen.findAllByRole('alert')).toHaveLength(3);
    expect(date()).toHaveAccessibleDescription('This field is required');
    await waitFor(() => expect(date()).toHaveFocus());
    choose('Topic *', 'buying');
    expect(screen.getByLabelText('Topic *')).not.toHaveAttribute('aria-invalid');
    expect(createConversation).not.toHaveBeenCalled();
  });

  it('takes the date from a calendar, where it cannot be typed and Esc only closes the calendar', () => {
    open();
    expect(document.querySelector('input')).toBeNull();
    fireEvent.click(date());
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('button', { name: 'Next month' })).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    pickDate();
    expect(date()).toHaveAccessibleName(/^Preferred Date \* \w{3}, \d{2}\/\d{2}\/\d{4}$/);
    expect(date()).toHaveFocus();
  });

  it('sends the request once, then opens the conversation', async () => {
    open();
    fill();
    const button = screen.getByRole('button', { name: 'Schedule Consultation' });
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(createConversation).toHaveBeenCalledExactlyOnceWith({ sellerId: 'u1' });
    expect(sendMessage).toHaveBeenCalledExactlyOnceWith('c1', { text: expect.stringContaining('Topic: selling') });
    expect(navigate).toHaveBeenCalled();
  });

  it('says why it was not sent, keeps what was entered, and can try again', async () => {
    sendMessage.mockRejectedValueOnce(new Error('offline'));
    open();
    fill();
    send();
    expect(await screen.findByRole('alert')).toHaveTextContent('Your request was not sent');
    expect(screen.getByLabelText('Topic *')).toHaveValue('selling');
    expect(onClose).not.toHaveBeenCalled();
    send();
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('tells agents that the profile is their own', async () => {
    open(true);
    fill();
    send();
    expect(await screen.findByRole('alert')).toHaveTextContent('This is your own profile');
    expect(createConversation).not.toHaveBeenCalled();
  });
});
