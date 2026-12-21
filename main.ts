// The Cartographer's Vault — hand-in program (Node 22, standard library).
//
// The game is the static site under game/ (open game/index.html in a desktop
// browser, or run `node serve.ts`). This program proves the room is solvable
// by driving the game's own puzzle rules headlessly from a locked door to
// the escape, then copies game/ and screenshots/ to the output directory
// and writes dossier.json with the vendored make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";
// @ts-ignore — plain ES module shared with the browser game
import { solveScript, allLocksOpen } from "./game/src/puzzles.js";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// 1. Play-test: the scripted solve must end outside the vault, every lock
//    open, with the iron key in hand. If a puzzle edit ever breaks the
//    chain, this refuses to hand in a room nobody can escape.
const { state, log } = solveScript();
const problems: string[] = [];
if (!state.escaped) problems.push("scripted solve never escaped");
if (!allLocksOpen(state)) problems.push(`locks left shut: ${JSON.stringify(state.locks)}`);
if (!state.inventory.includes("ironKey")) problems.push("iron key never reached the inventory");
if (problems.length > 0) {
  console.error(`play-test failed: ${problems.join("; ")}`);
  console.error(log.join("\n"));
  process.exit(1);
}
console.log(`play-test: escaped in ${log.length} scripted steps (${log.join(", ")})`);
console.log("locks: chain, keypad bolt and padlock all open; inventory holds the iron key");

// 2. Copy the game and its screenshots beside the dossier.
mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// 3. Dossier, under the scorer's caps: at most 4 screenshots of 256 KiB,
//    a bounded game tree, and a text budget for the source outline.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
  console.log(`dossier written to ${join(out, "dossier.json")}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`dossier refused: ${err.message}`);
  process.exit(1);
}
