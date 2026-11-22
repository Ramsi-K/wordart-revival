import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { STARTER_FONTS } from './catalog';

const FONTS_DIR = join(process.cwd(), 'public', 'fonts');

function creditsFor(id: string): string {
  return readFileSync(join(FONTS_DIR, id, 'CREDITS.md'), 'utf8');
}

// Names in bold on the "Reserved Font Name(s)" line of CREDITS.md.
function reservedNamesFromCredits(text: string): string[] {
  const line = text.split('\n').find((l) => l.startsWith('- Reserved Font Name'));
  if (!line) throw new Error('no Reserved Font Name line');
  return [...line.matchAll(/\*\*([^*]+)\*\*/g)]
    .map((m) => m[1])
    .filter((n) => !n.startsWith('none'));
}

describe('starter font catalog (R5)', () => {
  it('lists six fonts with unique ids', () => {
    expect(STARTER_FONTS).toHaveLength(6);
    const ids = STARTER_FONTS.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(STARTER_FONTS.map((f) => [f.id, f] as const))(
    '%s: font file and license file exist next to each other',
    (_id, f) => {
      expect(existsSync(join(FONTS_DIR, f.id, f.file))).toBe(true);
      expect(existsSync(join(FONTS_DIR, f.id, f.licenseFile))).toBe(true);
    },
  );

  it.each(STARTER_FONTS.map((f) => [f.id, f] as const))(
    '%s: metadata matches CREDITS.md',
    (_id, f) => {
      const credits = creditsFor(f.id);
      expect(credits).toContain(`- Designer: ${f.designer}`);
      expect(credits).toContain(`- Copyright: ${f.copyright}`);
      expect(credits).toContain(f.sourceUrl);
      expect(f.reservedNames).toEqual(reservedNamesFromCredits(credits));
    },
  );

  it('every font folder in public/fonts is in the catalog', () => {
    const ids = STARTER_FONTS.map((f) => f.id).sort();
    expect(ids).toEqual(
      ['abrilfatface', 'bungee', 'creepster', 'poppins', 'sourcesans3', 'zillaslab'],
    );
  });
});
