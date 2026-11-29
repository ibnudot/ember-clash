// Ember Clash — the program that hands the game in to make.fun.
//
// It copies game/ and screenshots/ from beside this file into the output
// directory and writes /output/dossier.json, the summary the judge reads,
// with the vendored make.fun library. Node 22 standard library only: no
// network, no install, no build step.
//
// The grader runs this program twice and both runs must write the same
// bytes, so the work below is fully deterministic: the output directory is
// cleared first, entries are copied in sorted order, and the dossier is
// built from the finished output directory, never from the repository.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

/** The environment variable naming the output directory outside the grader. */
const OUTPUT_ENV = 'MAKEFUN_OUTPUT_DIR';
/** The output directory inside the grader. */
const GRADER_OUTPUT = '/output';

/** The caps the gate scores the dossier against (from the kit's RULES.txt). */
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env[OUTPUT_ENV] ? process.env[OUTPUT_ENV]! : GRADER_OUTPUT;

/** Remove a path if it exists, so a stale file can never survive a run. */
function clearPath(path: string): void {
  if (existsSync(path)) rmSync(path, { recursive: true, force: true });
}

/**
 * Copy a directory tree in sorted order, plain files and directories only.
 * A symlink or special file stops the run instead of landing in the hand-in.
 */
function copySorted(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from).sort()) {
    const source = join(from, name);
    const target = join(to, name);
    const st = statSync(source);
    if (st.isDirectory()) copySorted(source, target);
    else if (st.isFile()) cpSync(source, target);
    else throw new Error(`main.ts: ${source} is not a plain file or directory`);
  }
}

/** Count the files and bytes under a directory, for the run's summary line. */
function tally(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  const walk = (d: string): void => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      const st = statSync(p);
      if (st.isDirectory()) walk(p);
      else if (st.isFile()) {
        files += 1;
        bytes += st.size;
      }
    }
  };
  walk(dir);
  return { files, bytes };
}

/** Every reason buildDossier would refuse this output, one line each. */
function listRefusals(dir: string): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(join(gameDir, 'index.html'))) found.push('game/index.html is missing');
  if (!existsSync(shotsDir)) {
    found.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) found.push('screenshots/ holds no image');
    if (shots.length > CAPS.screenshots.max) found.push(`screenshots/ has ${shots.length} files (max ${CAPS.screenshots.max})`);
    for (const name of shots) {
      const bytes = statSync(join(shotsDir, name)).size;
      if (bytes > CAPS.screenshots.max_bytes) found.push(`screenshots/${name} is ${bytes} bytes (max ${CAPS.screenshots.max_bytes})`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`screenshots/${name}: bad name`);
    }
  }
  if (existsSync(gameDir)) {
    const t = tally(gameDir);
    if (t.files > CAPS.game_max_files) found.push(`game/ has ${t.files} files (max ${CAPS.game_max_files})`);
    if (t.bytes > CAPS.game_max_bytes) found.push(`game/ is ${t.bytes} bytes (max ${CAPS.game_max_bytes})`);
  }
  return found;
}

clearPath(outDir);
mkdirSync(outDir, { recursive: true });
copySorted(join(here, 'game'), join(outDir, 'game'));
if (existsSync(join(here, 'screenshots'))) copySorted(join(here, 'screenshots'), join(outDir, 'screenshots'));

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, CAPS));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const refusals = listRefusals(outDir);
  console.error('main.ts: no dossier.json written: buildDossier refuses this entry.');
  for (const line of refusals) console.error(`  ${line}`);
  console.error(`(buildDossier stopped at the first it met: ${err.message})`);
  process.exitCode = 1;
  process.exit(1);
}

const gameTally = tally(join(outDir, 'game'));
const dossierBytes = statSync(join(outDir, 'dossier.json')).size;
console.log(
  `Ember Clash handed in: game/ ${gameTally.files} files, ${gameTally.bytes} bytes; ` +
    `dossier.json ${dossierBytes} bytes.`,
);
