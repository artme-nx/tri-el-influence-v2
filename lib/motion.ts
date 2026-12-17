// Zajednički uvjeti za pokret. Isti upiti stoje i u app/globals.css (raspored scena).
// Scene su „pinane“ preko position: sticky (CSS), a GSAP ScrollTrigger samo vodi animaciju (scrub).

/** Desktop: pune scene (sticky + scrub). */
export const MQ_DESKTOP = "(min-width: 64rem) and (prefers-reduced-motion: no-preference)";
/** Mobitel/tablet: iste scene u kraćem skrolu (sticky + scrub); raspored prilagođen uskom ekranu. */
export const MQ_MOBILE = "(max-width: 63.99rem) and (prefers-reduced-motion: no-preference)";
/** Uski ekran (s pokretom ili bez): npr. galerija kao traka za povlačenje prstom. */
export const MQ_NARROW = "(max-width: 63.99rem)";
/** Smanjeno kretanje: bez pinova i letenja, sadržaj se samo pojavi. */
export const MQ_REDUCE = "(prefers-reduced-motion: reduce)";

/** Čita brojčani token iz CSS-a (npr. --dogadaji-tilt). */
export function cssNumber(name: string, fallback: number) {
  if (typeof window === "undefined") return fallback;
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isFinite(v) ? v : fallback;
}

/** sessionStorage s try/catch (privatni prozor, blokirani podaci). */
export const session = {
  get(key: string): string | null {
    try {
      return window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      window.sessionStorage.setItem(key, value);
    } catch {
      /* nije dostupno — stanje vrijedi samo do osvježavanja */
    }
  },
};

/**
 * Heroj javlja navigaciji kad u uvodu crta loga postane okvir ekrana (detail: true) ili se skrolom vrati (false).
 * Zadnje stanje stoji i na <html data-intro="otkriven">, za komponentu koja se pretplati kasnije.
 */
export const INTRO_EVENT = "tei:intro";
