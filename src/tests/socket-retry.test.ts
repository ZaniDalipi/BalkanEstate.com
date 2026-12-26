import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { retryWhenTurnedAway } from '@/services/socketRetry';

const fakeConnection = () => {
  const handlers: Record<string, () => void> = {};
  return { active: false, connect: vi.fn(), on: (event: string, handler: () => void) => { handlers[event] = handler; }, happens: (event: string) => handlers[event]() };
};
const watch = (ready: () => Promise<boolean>) => {
  const connection = fakeConnection();
  return { connection, stop: retryWhenTurnedAway(connection as unknown as Parameters<typeof retryWhenTurnedAway>[0], ready) };
};

describe('a live connection the server turned away', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('is opened again with a fresh token', async () => {
    const ready = vi.fn().mockResolvedValue(true);
    const { connection } = watch(ready);
    connection.happens('connect_error');
    expect(connection.connect).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2_000);
    expect(ready).toHaveBeenCalledTimes(1);
    expect(connection.connect).toHaveBeenCalledTimes(1);
  });

  it('waits longer each time, and starts over once connected', async () => {
    const { connection } = watch(async () => true);
    connection.happens('connect_error');
    await vi.advanceTimersByTimeAsync(2_000);
    connection.happens('connect_error');
    await vi.advanceTimersByTimeAsync(2_000);
    expect(connection.connect).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(connection.connect).toHaveBeenCalledTimes(2);
    connection.happens('connect');
    connection.happens('disconnect');
    await vi.advanceTimersByTimeAsync(2_000);
    expect(connection.connect).toHaveBeenCalledTimes(3);
  });

  it('is left alone while socket.io retries by itself, and after signing out', async () => {
    const { connection, stop } = watch(async () => true);
    connection.active = true;
    connection.happens('disconnect');
    await vi.advanceTimersByTimeAsync(120_000);
    connection.active = false;
    connection.happens('disconnect');
    stop();
    await vi.advanceTimersByTimeAsync(120_000);
    expect(connection.connect).not.toHaveBeenCalled();
  });
});
