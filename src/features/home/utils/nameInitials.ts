/** Up to two capital letters for a name: "Balkan Estate AI" → "BE", "darko" → "D". */
export function nameInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((w) => [...w][0].toLocaleUpperCase()).join('') || '?';
}
