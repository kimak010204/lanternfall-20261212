// LANTERNFALL hand-in program: copies the static game and screenshots into
// the output directory, then writes the make.fun dossier for the bundle.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function main(): void {
  const repoDir = fileURLToPath(new URL('.', import.meta.url));
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  for (const part of ['game', 'screenshots']) {
    if (!existsSync(join(repoDir, part))) {
      throw new Error(`missing ${part}/ directory next to main.ts`);
    }
  }
  const shots = readdirSync(join(repoDir, 'screenshots'))
    .filter((name) => /\.(jpe?g|png)$/i.test(name)).sort();
  if (shots.length === 0) throw new Error('screenshots/ contains no images');
  mkdirSync(outDir, { recursive: true });
  cpSync(join(repoDir, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(join(repoDir, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`lanternfall: ${shots.length} screenshots, dossier ${dossier.length} bytes -> ${outDir}`);
}

try {
  main();
} catch (err) {
  console.error(`lanternfall: hand-in failed: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
}
