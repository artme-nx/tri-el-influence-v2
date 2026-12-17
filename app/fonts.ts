// Učitavači fontova (next/font traži statičan poziv u kodu). Obitelji i zamjenski fontovi su SAMO u tokenima
// (design/tokens.json → primitive.font.display / serif / sans), koji čitaju varijable --font-display, --font-serif, --font-sans.
// Učitavaju se samo debljine koje stranica koristi; svi s font-display: swap i znakovima latin-ext (č, ć, đ, š, ž).
// Logo (monogram i natpis „TRI EL INFLUENCE“) nije tekst nego crtež iz pravog loga (lib/logo-shape.ts), pa ne ovisi
// o ovim fontovima.
import { Anton, Outfit } from "next/font/google";
import localFont from "next/font/local";

/** Brojke i golemi natpisi (700+, 10,4 mil., rezultati, množitelji, tri brojke, „JAVITE SE“). Anton ima samo 400. */
export const displayFont = Anton({
  variable: "--font-display",
  subsets: ["latin", "latin-ext"],
  weight: "400",
  display: "swap",
});

/**
 * Rečenice: naslov heroja i tri tvrdnje u O nama. Jedna vlastita datoteka: rez za naslove (optička veličina 72)
 * u debljini Light (300), bez kurziva, sa znakovima latin i latin-ext (33 KB). Googleov učitavač ne može zadati
 * i rez i jednu debljinu, pa je datoteka izrezana iz statične inačice. Licenca: font-files/OFL.txt.
 */
export const serifFont = localFont({
  src: "./font-files/newsreader-72pt-light.woff2",
  variable: "--font-serif",
  weight: "300",
  style: "normal",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

/** Sve ostalo: navigacija, popis klijenata, traka, podnaslovi, tekst, potpisi, forma, footer. */
export const sansFont = Outfit({
  variable: "--font-sans",
  subsets: ["latin", "latin-ext"],
  weight: ["200", "300", "400"],
  display: "swap",
});

export const fontVariables = [displayFont.variable, serifFont.variable, sansFont.variable].join(" ");
