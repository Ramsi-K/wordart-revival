// The characters every starter font must have and every exported font contains
// (spec 6, design section 1). CHARSET is the export order.
export const CAPITALS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz';
export const DIGITS = '0123456789';
export const SYMBOLS = `.,;:!?'"-()&@#`;
export const CHARSET = CAPITALS + LOWERCASE + DIGITS + SYMBOLS;

export type CharGroup = 'capitals' | 'lowercase' | 'digits' | 'symbols';

/** The group a character belongs to. Anything outside the capitals, lowercase and digits counts as a symbol. */
export function groupOf(ch: string): CharGroup {
  if (CAPITALS.includes(ch)) return 'capitals';
  if (LOWERCASE.includes(ch)) return 'lowercase';
  if (DIGITS.includes(ch)) return 'digits';
  return 'symbols';
}
