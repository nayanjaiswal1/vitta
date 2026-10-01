/** A group member's name as shown in split pickers (external name, else the user's name). */
export function memberDisplayName(m: any): string {
  return (
    m.displayName ||
    m.externalName ||
    [m.user?.firstName, m.user?.lastName].filter(Boolean).join(' ') ||
    'Member'
  );
}

export function round2(n: number) {
  return Math.round(n * 100) / 100;
}

/** Even split with the rounding remainder on the first key, so shares always sum exactly. */
export function splitEqually(amount: number, keys: string[]): Record<string, number> {
  if (keys.length === 0) return {};
  const base = Math.floor((amount / keys.length) * 100) / 100;
  const remainder = round2(amount - base * keys.length);
  return Object.fromEntries(keys.map((key, i) => [key, i === 0 ? round2(base + remainder) : base]));
}
