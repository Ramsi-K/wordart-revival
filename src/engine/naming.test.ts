import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { STARTER_FONTS } from '../fonts/catalog';
import { makePostScriptName, NameError, resolveFamilyName } from './naming';

const byId = (id: string) => {
  const f = STARTER_FONTS.find((s) => s.id === id);
  if (!f) throw new Error(id);
  return f;
};
const poppins = byId('poppins');
const abril = byId('abrilfatface');

describe('resolveFamilyName', () => {
  it('generates "<name> Remix" for a font without reserved names (R3.3)', () => {
    const r = resolveFamilyName('', poppins);
    expect(r.ok && r.names.familyName).toBe('Poppins Remix');
    const blank = resolveFamilyName('   ', poppins);
    expect(blank.ok && blank.names.familyName).toBe('Poppins Remix');
  });

  it('generates the generic fallback for a font with reserved names (R3.3)', () => {
    const r = resolveFamilyName('', abril);
    expect(r.ok && r.names.familyName).toBe('WordArt Revival Custom');
    expect(r.ok && r.names.postScriptName).toBe('WordArtRevivalCustom-Regular');
  });

  it('uses a typed name, trimmed (R3.3)', () => {
    const r = resolveFamilyName('  My Font ', poppins);
    expect(r.ok && r.names.familyName).toBe('My Font');
    expect(r.ok && r.names.postScriptName).toBe('MyFont-Regular');
  });

  it('rejects a reserved name case-insensitively and names it (R3.4)', () => {
    const r = resolveFamilyName('my ABRIL fancy', abril);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error).toBeInstanceOf(NameError);
      expect(r.error.reservedName).toBe('Abril');
      expect(r.error.message).toContain('"Abril"');
    }
    const s = resolveFamilyName('Source Serif', byId('sourcesans3'));
    expect(!s.ok && s.error.reservedName).toBe('Source');
  });

  it('rejects the starter family name (R3.4)', () => {
    const r = resolveFamilyName('poppins', poppins);
    expect(r.ok).toBe(false);
  });

  it('rejects names over 31 characters and control characters', () => {
    expect(resolveFamilyName('x'.repeat(32), poppins).ok).toBe(false);
    expect(resolveFamilyName('x'.repeat(31), poppins).ok).toBe(true);
    expect(resolveFamilyName('a\nb', poppins).ok).toBe(false);
  });
});

describe('makePostScriptName', () => {
  it('removes spaces, brackets and non-ASCII, appends -Regular (R3.6)', () => {
    expect(makePostScriptName('A (B) [C] {D} <E> /F %G é ü')).toBe('ABCDEFG-Regular');
  });

  it('uses a fallback when nothing is left', () => {
    expect(makePostScriptName('é ü')).toBe('WordArtRevivalCustom-Regular');
  });

  it('is at most 63 characters and keeps the suffix', () => {
    const n = makePostScriptName('a'.repeat(200));
    expect(n.length).toBe(63);
    expect(n.endsWith('-Regular')).toBe(true);
  });
});

describe('P5: resolved names never contain a reserved name (R3.4)', () => {
  const withReserved = STARTER_FONTS.filter((s) => s.reservedNames.length > 0);
  const arbCase = (s: string) =>
    fc
      .array(fc.boolean(), { minLength: s.length, maxLength: s.length })
      .map((flags) => [...s].map((c, i) => (flags[i] ? c.toUpperCase() : c.toLowerCase())).join(''));
  const arbTargeted = fc
    .constantFrom(...withReserved)
    .chain((starter) =>
      fc
        .constantFrom(...starter.reservedNames)
        .chain((r) => fc.tuple(arbCase(r), fc.string(), fc.string()))
        .map(([mid, pre, post]) => ({ starter, typed: pre + mid + post })),
    );

  it('rejects targeted strings built around each reserved name', () => {
    fc.assert(
      fc.property(arbTargeted, ({ starter, typed }) => {
        const r = resolveFamilyName(typed, starter);
        expect(r.ok).toBe(false);
      }),
    );
  });

  // Found in review: "Ab ril" passed the family-name check but produced the
  // PostScript name "Abril-Regular". Split reserved names with characters the
  // PostScript name drops (space, brackets, non-ASCII) and expect rejection.
  const arbSplit = fc
    .constantFrom(...withReserved)
    .chain((starter) =>
      fc
        .constantFrom(...starter.reservedNames)
        .chain((r) =>
          fc.tuple(
            arbCase(r.replace(/\s/g, '')),
            fc.array(fc.constantFrom(' ', '(', ')', '[', '/', '%', 'é', '\u00a0'), { minLength: 1, maxLength: 3 }),
            fc.nat(),
          ),
        )
        .map(([name, junk, at]) => {
          const i = 1 + (at % (name.length - 1));
          return { starter, typed: name.slice(0, i) + junk.join('') + name.slice(i) };
        }),
    );

  it('rejects reserved names split by characters the PostScript name drops', () => {
    expect(resolveFamilyName('Ab ril', STARTER_FONTS.find((s) => s.id === 'abrilfatface')!).ok).toBe(false);
    fc.assert(
      fc.property(arbSplit, ({ starter, typed }) => {
        expect(resolveFamilyName(typed, starter).ok).toBe(false);
      }),
    );
  });

  it('never accepts a name with a reserved name, for any string', () => {
    fc.assert(
      fc.property(fc.constantFrom(...STARTER_FONTS), fc.string(), (starter, typed) => {
        const r = resolveFamilyName(typed, starter);
        if (r.ok) {
          const lower = r.names.familyName.toLowerCase();
          const ps = r.names.postScriptName.toLowerCase();
          for (const reserved of starter.reservedNames) {
            expect(lower.includes(reserved.toLowerCase())).toBe(false);
            expect(ps.includes(reserved.toLowerCase().replace(/\s/g, ''))).toBe(false);
          }
          expect(r.names.postScriptName.length).toBeLessThanOrEqual(63);
          expect(r.names.postScriptName).toMatch(/^[\x21-\x7e]+$/);
          expect(r.names.postScriptName).not.toMatch(/[[\](){}<>/%]/);
        }
      }),
    );
  });
});
