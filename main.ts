// Lullock hands itself in. The repository's game/ and screenshots/ are copied to the output
// directory and the dossier the judge reads is written there by the house library kept in vendor/,
// unchanged, so the gate's own build of the same dossier matches these bytes exactly.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The house caps the dossier house checks against (reference/gate.json): the text is trimmed to
// 160 KiB, screenshots are at most four files of at most 256 KiB, and game/ stays inside the
// scorer's own file and byte limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(output, { recursive: true });
cpSync(join(root, 'game'), join(output, 'game'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  cpSync(join(root, 'screenshots'), join(output, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(output, 'dossier.json'), buildDossier(output, caps));
  console.log('Lullock: game/, screenshots/ and dossier.json written to', output);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error('the dossier house refused this hand-in:');
  console.error(error.message);
  process.exitCode = 1;
}
