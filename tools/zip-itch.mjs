// Zips dist/ into wordart-revival-itch.zip for an itch.io HTML5 upload.
// Run through `npm run zip:itch`, which builds first. index.html sits at the zip root.
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { zipSync } from 'fflate';

const dist = 'dist';
const out = 'wordart-revival-itch.zip';

if (!existsSync(join(dist, 'index.html'))) {
  console.error('dist/index.html not found. Run the build first.');
  process.exit(1);
}

const files = {};
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else files[relative(dist, full).split(sep).join('/')] = readFileSync(full);
  }
};
walk(dist);

writeFileSync(out, zipSync(files, { level: 9 }));
console.log(`${out}: ${Object.keys(files).length} files, ${(statSync(out).size / 1024).toFixed(0)} KiB`);
