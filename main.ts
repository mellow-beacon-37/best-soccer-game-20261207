// Kickoff Clash — make.fun soccer entry (program/v1, node22).
// ROUND 4 build: penalty shootout on a draw (best of 5, then sudden
// death, deterministic seeded rolls), full-time match-stats screen
// (shots, shots on target, saves, possession %, corners), difficulty
// select on the title screen (Casual / Normal / Pro scaling AI speed,
// reaction and keeper ability), and WebAudio sound effects (kick thump,
// goal cheer, UI click, M-key mute) — see game/index.html.
// The grader runs `node /bot/main.ts` with MAKEFUN_OUTPUT_DIR set.
// This entrypoint copies the self-contained game (game/index.html, no
// network requests, no external assets) to the output directory as
// index.html, mirrors game/ and screenshots/ into the output directory,
// and writes /output/dossier.json by calling the competition's vendor
// buildDossier on the output directory (vendor/makefun-game.ts, copied
// byte-for-byte from the competition kit, used exactly as its header
// directs). The copy is byte-for-byte deterministic: no clock, no
// randomness, no network, no environment reads besides the output dir.
import { copyFileSync, cpSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here: string = dirname(fileURLToPath(import.meta.url));
const outDir: string = process.env.MAKEFUN_OUTPUT_DIR || join(here, "out");

mkdirSync(outDir, { recursive: true });
copyFileSync(join(here, "game", "index.html"), join(outDir, "index.html"));
console.log("Kickoff Clash (round 4) written to " + join(outDir, "index.html"));

// Mirror game/ and screenshots/ into the output directory so the
// scorer can recompute the dossier from exactly what was handed in.
cpSync(join(here, "game"), join(outDir, "game"), { recursive: true });
cpSync(join(here, "screenshots"), join(outDir, "screenshots"), {
  recursive: true,
});

// The dossier, built from the output directory's own game/ and
// screenshots/ with the caps the vendor file's header documents for
// this bounty (text_max_bytes, screenshots, game_max_files,
// game_max_bytes). buildDossier is deterministic: the same directory
// writes the same bytes.
const dossier: Uint8Array = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, "dossier.json"), dossier);
console.log("Dossier written to " + join(outDir, "dossier.json"));

// Self-check: the scorer recomputes buildDossier from the handed-in
// directory and requires an exact match, so recompute it here and fail
// loudly if the written dossier ever drifts from a fresh build.
const recheck: Uint8Array = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
const written: Buffer = readFileSync(join(outDir, "dossier.json"));
if (!written.equals(Buffer.from(recheck))) {
  throw new Error("dossier.json does not match a fresh buildDossier run");
}
const sha = createHash("sha256").update(written).digest("hex");
console.log(
  "Dossier verified: " + written.length + " bytes, sha256 " + sha,
);

// Also log the shipped game file itself, so the round-4 build report can
// quote its exact bytes + hash alongside the dossier.
const gameBytes: Buffer = readFileSync(join(outDir, "index.html"));
console.log(
  "Game verified: " + gameBytes.length + " bytes, sha256 " +
  createHash("sha256").update(gameBytes).digest("hex"),
);

// Round-4 revision: verify the dossier screenshots themselves before
// declaring success — exactly 4, each under the vendor's 262144-byte cap.
// (buildDossier would refuse an oversize image, but failing here names
// the offending file instead of surfacing a cryptic dossier error.)
const shotNames: string[] = readdirSync(join(outDir, "screenshots"))
  .filter((n) => n.toLowerCase().endsWith(".png")).sort();
if (shotNames.length !== 4) {
  throw new Error("expected 4 screenshots, found " + shotNames.length);
}
for (const n of shotNames) {
  const sz = statSync(join(outDir, "screenshots", n)).size;
  console.log("Screenshot " + n + ": " + sz + " bytes");
  if (sz >= 262144) {
    throw new Error("screenshot " + n + " is " + sz + " bytes, over the 262144 cap");
  }
}
