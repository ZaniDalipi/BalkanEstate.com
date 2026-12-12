/**
 * A copy of `map` with `key` changed by `change` (undefined removes it), or
 * `map` itself when the key is missing or nothing changed, so React state
 * setters skip re-rendering.
 */
export const updateEntry = <K, V>(map: Map<K, V>, key: K, change: (value: V) => V | undefined): Map<K, V> => {
  const existing = map.get(key);
  if (existing === undefined) return map;
  const value = change(existing);
  if (value === existing) return map;
  const next = new Map(map);
  if (value === undefined) next.delete(key);
  else next.set(key, value);
  return next;
};

/** A copy of `map` with `key` set to `value`. */
export const setEntry = <K, V>(map: Map<K, V>, key: K, value: V): Map<K, V> => new Map(map).set(key, value);
