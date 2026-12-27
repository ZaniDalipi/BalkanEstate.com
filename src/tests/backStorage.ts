import type { Mock } from 'vitest';

type StubbedStorage = Record<'getItem' | 'setItem' | 'removeItem', Mock>;

/** The test setup stubs both storages with vi.fn()s; backs one with a real map, which is returned. */
export const backStorage = (name: 'sessionStorage' | 'localStorage'): Map<string, string> => {
  const entries = new Map<string, string>();
  const storage = window[name] as unknown as StubbedStorage;
  storage.getItem.mockImplementation((key: string) => entries.get(key) ?? null);
  storage.setItem.mockImplementation((key: string, value: string) => void entries.set(key, value));
  storage.removeItem.mockImplementation((key: string) => void entries.delete(key));
  return entries;
};
