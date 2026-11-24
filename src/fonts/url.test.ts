import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import config from '../../vite.config';
import { STARTER_FONTS } from './catalog';
import { starterFontUrl } from './url';

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? sourceFiles(p) : /\.(ts|tsx)$/.test(n) && !/\.test\./.test(n) ? [p] : [];
  });
}

describe('relative font paths (R16.1)', () => {
  it('builds with a relative base', () => {
    expect(config.base).toBe('./');
  });

  it('starterFontUrl follows BASE_URL, so a relative build gives relative URLs', () => {
    const s = STARTER_FONTS[0];
    expect(starterFontUrl(s, './')).toBe(`./fonts/${s.id}/${s.file}`);
    expect(starterFontUrl(s, '/game/')).toBe(`/game/fonts/${s.id}/${s.file}`);
    for (const f of STARTER_FONTS) expect(starterFontUrl(f, './').startsWith('./')).toBe(true);
  });

  it('no source file fetches an absolute /fonts path', () => {
    for (const file of sourceFiles('src')) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/['"`]\/fonts\//);
    }
  });
});
