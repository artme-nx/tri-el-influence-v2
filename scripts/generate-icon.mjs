// Favicon (app/icon.svg) iz tokena: boje osnovne palete (lib/palettes.json), potezi iz components/monogram.tsx.
// Pokreće se uz `npm run tokens`. U drugim paletama favicon se mijenja u hodu (lib/palette.ts → syncPaletteChrome).
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const palettes = JSON.parse(readFileSync(new URL("lib/palettes.json", root), "utf8"));
const def = palettes.list.find((p) => p.id === palettes.default) ?? palettes.list[0];
const src = readFileSync(new URL("components/monogram.tsx", root), "utf8");
const paths = JSON.parse(src.match(/MONOGRAM_PATHS = (\[[^\]]+\])/)[1]);

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${def.background}"/>` +
  `<g transform="translate(9 10.6) scale(0.0523)" fill="none" stroke="${def.foreground}" stroke-width="48" stroke-linejoin="miter">` +
  paths.map((d) => `<path d="${d}"/>`).join("") +
  `</g></svg>\n`;
writeFileSync(new URL("app/icon.svg", root), svg);
console.log("Generated: app/icon.svg");
