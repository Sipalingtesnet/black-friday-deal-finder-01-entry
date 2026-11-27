// TrueDeal — black-friday-deal-finder-01 hand-in program (Node 22, standard library only).
//
// What this program hands in: the static site in app/ (index.html, one stylesheet, and the ES modules deals.js,
// format.js, filters.js, views.js and main.js) together with the four screenshots in screenshots/ — the desktop
// grid cover, a deal detail page, a filtered grid and the 390px phone view. It copies both directories into the
// output directory and writes dossier.json with the kit's buildDossier, which is the file the judge reads: the
// contact sheet of the screenshots, the first load's file and byte totals, and the source outline.
//
// The deals themselves are not fetched at hand-in time and never at run time: they were read off the stores' own
// product pages on 27 Nov 2026 and written into app/deals.js, which is the site's single source of truth. The
// price-check log that backs them lives in the build scratch directory, not in the entry.
//
// vendor/makefun-frontend.ts is the kit's copy and is left exactly as the kit ships it: the scorer rebuilds
// dossier.json with its own copy and compares the two byte for byte.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps: text_max_bytes shapes the dossier's text, the rest refuse an entry the scorer would refuse
// (at most 4 screenshots, each at most 256 KiB; at most 993 files and directories in app/, 16 MiB of app files).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, app_max_files: 993, app_max_bytes: 16777216 }),
);

// One line so the hand-in is visible in the grader's log: what was copied, and how big the dossier came out.
const dossierBytes = (await import('node:fs')).statSync(join(out, 'dossier.json')).size;
console.log(`TrueDeal handed in: app/ + screenshots/ copied to ${out}; dossier.json ${dossierBytes} bytes.`);
