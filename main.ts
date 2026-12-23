// SNAPWIRE submission packager (Node 22 stdlib only).
// Writes every output file fresh with writeFileSync(..., { mode: 0o644 }) — never cpSync/copyFileSync —
// ensuring fast, deterministic, byte-identical runs from read-only mounts.

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const ROOT_DIR = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const PACKAGER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function writeTreeFresh(srcDir: string, dstDir: string): number {
  mkdirSync(dstDir, { recursive: true, mode: 0o755 });
  const entries = readdirSync(srcDir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  let writtenCount = 0;
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const srcPath = join(srcDir, entry.name);
    const dstPath = join(dstDir, entry.name);
    const info = statSync(srcPath);
    if (info.isDirectory()) {
      writtenCount += writeTreeFresh(srcPath, dstPath);
    } else if (info.isFile()) {
      const payload = readFileSync(srcPath);
      writeFileSync(dstPath, payload, { mode: 0o644 });
      writtenCount += 1;
    }
  }
  return writtenCount;
}

function packageSnapwireEntry(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true, mode: 0o755 });

  const gameSrc = join(ROOT_DIR, 'game');
  const shotsSrc = join(ROOT_DIR, 'screenshots');

  if (!existsSync(gameSrc)) {
    throw new Error(`Missing game directory: ${gameSrc}`);
  }
  writeTreeFresh(gameSrc, join(OUTPUT_DIR, 'game'));

  const shotsDst = join(OUTPUT_DIR, 'screenshots');
  mkdirSync(shotsDst, { recursive: true, mode: 0o755 });
  if (existsSync(shotsSrc)) {
    writeTreeFresh(shotsSrc, shotsDst);
  }

  try {
    const dossierBytes = buildDossier(OUTPUT_DIR, PACKAGER_CAPS);
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierBytes, { mode: 0o644 });
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`SNAPWIRE dossier build refused: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

packageSnapwireEntry();
