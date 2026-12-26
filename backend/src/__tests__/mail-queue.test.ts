import { MailQueue } from '../services/mailQueue';

describe('Mail queue', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const setup = () => {
    const sent: string[] = [];
    const queue = new MailQueue(1000, 300_000);
    const add = (name: string, lane: 'direct' | 'alerts', send = async () => { sent.push(name); }) => queue.add(send, lane);
    return { sent, add };
  };

  it('sends a confirmation right away, however many alerts are waiting', async () => {
    const { sent, add } = setup();
    void add('alert 1', 'alerts'); void add('alert 2', 'alerts'); void add('alert 3', 'alerts');
    void add('confirm', 'direct');
    await jest.advanceTimersByTimeAsync(1000);
    expect(sent).toEqual(['alert 1', 'confirm']);
    await jest.advanceTimersByTimeAsync(300_000);
    expect(sent).toEqual(['alert 1', 'confirm', 'alert 2']);
    await jest.advanceTimersByTimeAsync(300_000);
    expect(sent).toHaveLength(4);
  });

  it('keeps a second between any two emails', async () => {
    const { sent, add } = setup();
    void add('a', 'direct'); void add('b', 'direct'); void add('c', 'alerts');
    await jest.advanceTimersByTimeAsync(0);
    expect(sent).toHaveLength(1);
    await jest.advanceTimersByTimeAsync(999);
    expect(sent).toHaveLength(1);
    await jest.advanceTimersByTimeAsync(1001);
    expect(sent).toHaveLength(3);
  });

  it('tells the caller about a failure and goes on with the next email', async () => {
    const { sent, add } = setup();
    const failed = expect(add('bad', 'direct', async () => { throw new Error('refused'); })).rejects.toThrow('refused');
    const next = add('good', 'direct');
    await jest.advanceTimersByTimeAsync(1000);
    await failed; await next;
    expect(sent).toEqual(['good']);
  });
});
