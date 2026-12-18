/**
 * Arrow-key movement through a list with one tab stop (a roving tabindex).
 * The cities run north to south, so Down/Right go to the next one and Up/Left
 * to the previous, wrapping at the ends; Home and End jump to the first and
 * last. Any other key returns null (not handled).
 */
export function rovingIndex(key: string, index: number, length: number): number | null {
  if (length <= 0) return null;
  switch (key) {
    case 'ArrowDown':
    case 'ArrowRight': return (index + 1) % length;
    case 'ArrowUp':
    case 'ArrowLeft': return (index - 1 + length) % length;
    case 'Home': return 0;
    case 'End': return length - 1;
    default: return null;
  }
}
