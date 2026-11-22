import type { StarterFont } from '../fonts/catalog';

export type Names = { familyName: string; postScriptName: string };

export type NameResult = { ok: true; names: Names } | { ok: false; error: NameError };

export class NameError extends Error {
  readonly reservedName: string | null;
  constructor(message: string, reservedName: string | null = null) {
    super(message);
    this.name = 'NameError';
    this.reservedName = reservedName;
  }
}

const MAX_FAMILY_LENGTH = 31;
const MAX_POSTSCRIPT_LENGTH = 63;
const POSTSCRIPT_SUFFIX = '-Regular';
const FALLBACK_NAME = 'WordArt Revival Custom';
const POSTSCRIPT_FORBIDDEN = new Set('[](){}<>/%');

/** Keep only characters allowed in a PostScript name (ASCII 33-126 minus `[](){}<>/%`). */
function makePostScriptBase(name: string): string {
  let base = '';
  for (const ch of name) {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 33 && code <= 126 && !POSTSCRIPT_FORBIDDEN.has(ch)) base += ch;
  }
  return base;
}

export function makePostScriptName(familyName: string): string {
  let base = makePostScriptBase(familyName);
  // Cut the base so the suffix always survives and the total stays within 63.
  base = base.slice(0, MAX_POSTSCRIPT_LENGTH - POSTSCRIPT_SUFFIX.length);
  if (base === '') return 'WordArtRevivalCustom' + POSTSCRIPT_SUFFIX;
  return base + POSTSCRIPT_SUFFIX;
}

function fail(message: string, reservedName: string | null = null): NameResult {
  return { ok: false, error: new NameError(message, reservedName) };
}

export function resolveFamilyName(typed: string, starter: StarterFont): NameResult {
  const trimmed = typed.trim();
  const familyName =
    trimmed !== ''
      ? trimmed
      : starter.reservedNames.length === 0
        ? `${starter.displayName} Remix`
        : FALLBACK_NAME;

  const lower = familyName.toLowerCase();
  // The PostScript name drops spaces and other characters, so "Ab ril" would
  // become "Abril-Regular". Check that form too (OFL reserved-name rule).
  const postScriptLower = makePostScriptName(familyName).toLowerCase();
  for (const reserved of starter.reservedNames) {
    const r = reserved.toLowerCase();
    if (lower.includes(r) || postScriptLower.includes(makePostScriptBase(r))) {
      return fail(
        `The name "${familyName}" contains the reserved font name "${reserved}". Pick a different name.`,
        reserved,
      );
    }
  }
  if (lower === starter.displayName.toLowerCase()) {
    return fail(`The name must differ from the starter font name "${starter.displayName}".`);
  }
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f-\u009f]/.test(familyName)) {
    return fail('The name must not contain control characters.');
  }
  if (familyName.length > MAX_FAMILY_LENGTH) {
    return fail(`The name must be at most ${MAX_FAMILY_LENGTH} characters.`);
  }
  return { ok: true, names: { familyName, postScriptName: makePostScriptName(familyName) } };
}
