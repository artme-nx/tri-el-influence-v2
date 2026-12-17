// Palete boja za usporedbu (vidljive su u lib/palettes.json). Same boje su SAMO u design/tokens.json → app/tokens.css,
// gdje svaka paleta osim osnovne ima svoj blok :root[data-paleta="…"]. Ovdje je samo izbor palete.
import { session } from "./motion";
import { MONOGRAM_PATHS } from "@/components/monogram";

export type Palette = { id: string; name: string };

/** Ključ u sessionStorage i parametar u adresi (?paleta=b). */
export const PALETTE_STORE = "tei-paleta";
export const PALETTE_PARAM = "paleta";

/**
 * Skripta prije prvog iscrtavanja: postavi data-paleta iz adrese ili iz sessionStorage, bez treptaja.
 * Adresa ima prednost i zapamti se za ostatak posjeta.
 */
export function paletteBootScript(ids: readonly string[]) {
  return `(function(){var d=document.documentElement,ok=${JSON.stringify(ids)},p=null;try{p=new URLSearchParams(location.search).get(${JSON.stringify(PALETTE_PARAM)})}catch(e){}p=p&&p.toLowerCase();try{if(ok.indexOf(p)>-1)sessionStorage.setItem(${JSON.stringify(PALETTE_STORE)},p);else p=sessionStorage.getItem(${JSON.stringify(PALETTE_STORE)})}catch(e){}if(ok.indexOf(p)>-1)d.setAttribute("data-paleta",p)})()`;
}

/**
 * Boja preglednika (meta theme-color) i favicon prate aktivnu paletu.
 * Boje se čitaju iz CSS varijabli aktivne palete (tokeni), potezi iz monograma; u kodu nema boja.
 */
export function syncPaletteChrome() {
  const css = getComputedStyle(document.documentElement);
  const bg = css.getPropertyValue("--background").trim();
  const fg = css.getPropertyValue("--foreground").trim();
  if (bg) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg);
  const icon = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
  if (!icon || !bg || !fg) return;
  icon.dataset.original ??= icon.getAttribute("href") ?? "";
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${bg}"/>` +
    `<g transform="translate(9 10.6) scale(0.0523)" fill="none" stroke="${fg}" stroke-width="48">` +
    MONOGRAM_PATHS.map((d) => `<path d="${d}"/>`).join("") +
    `</g></svg>`;
  icon.setAttribute("type", "image/svg+xml");
  icon.setAttribute("href", `data:image/svg+xml,${encodeURIComponent(svg)}`);
}

/** Promjena palete u hodu: bez ponovnog učitavanja, uvod se ne pokreće ponovno. */
export function applyPalette(id: string) {
  document.documentElement.setAttribute("data-paleta", id);
  session.set(PALETTE_STORE, id);
  // adresa prati izbor, da osvježavanje ili kopirani link pokažu istu paletu
  const url = new URL(window.location.href);
  url.searchParams.set(PALETTE_PARAM, id);
  window.history.replaceState(window.history.state, "", url);
  syncPaletteChrome();
}
