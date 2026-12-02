// CLOUDBUCKET hand-in (Node 22, standard library only): copy game/ and
// screenshots/ beside this file into /output and write dossier.json with
// the vendored make.fun library, so the judge reads exactly these bytes.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Outputs are left readable by every user (0644 files, 0755 folders),
// because the grader collects them as another user.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function tryChmod(path: string, mode: number): void {
  // Best effort only: in the grader sandbox /output is owned by root and
  // this program runs as an unprivileged user, so chmod can throw EPERM.
  // Copied files already arrive readable (0444/0555), so never fail on it.
  try {
    chmodSync(path, mode);
  } catch {
    // Ignore: readability does not depend on chmod succeeding.
  }
}

function makeReadable(dir: string, isOutputRoot = false): void {
  // Never chmod the output root itself: it belongs to the grader.
  if (!isOutputRoot) tryChmod(dir, 0o755);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) makeReadable(path);
    else if (entry.isFile()) tryChmod(path, 0o644);
  }
}

function requireDir(name: string): string {
  const path = join(here, name);
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    throw new Error(`main.ts: ${name}/ is missing beside main.ts`);
  }
  return path;
}

mkdirSync(out, { recursive: true });
cpSync(requireDir('game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(requireDir('screenshots'), join(out, 'screenshots'), { recursive: true });

writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
makeReadable(out, true);
