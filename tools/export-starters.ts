// Spec 1 task 9: write an unedited export of every starter font to
// scratch/exports/ for external validation (FontForge MCP ff_validate and
// tools/validate_font.py). Dev-time only, not part of `npm test`.
//
// Run with: npm run export:starters
// It runs through Vitest so it can import the TypeScript engine directly.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { it } from 'vitest';
import { STARTER_FONTS } from '../src/fonts/catalog';
import { exportFont } from '../src/engine/export';
import { loadFont } from '../src/engine/load';
import { resolveFamilyName } from '../src/engine/naming';

const outDir = join(__dirname, '../scratch/exports');

it('exports every starter font unedited', () => {
  mkdirSync(outDir, { recursive: true });
  const lines: string[] = [];
  STARTER_FONTS.forEach((starter, i) => {
    const buf = readFileSync(join(__dirname, '../public/fonts', starter.id, starter.file));
    const model = loadFont(
      buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer,
      starter.id,
    );
    const result = resolveFamilyName(`WR Check ${i + 1}`, starter);
    if (!result.ok) throw result.error;
    const file = join(outDir, `${starter.id}.otf`);
    writeFileSync(file, Buffer.from(exportFont(model, result.names, starter)));
    lines.push(`${starter.id}\t${result.names.familyName}\t${file}`);
  });
  writeFileSync(join(outDir, 'index.tsv'), lines.join('\n') + '\n');
});
