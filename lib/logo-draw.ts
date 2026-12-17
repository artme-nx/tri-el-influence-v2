import { GEO } from "./logo-shape";

/**
 * Crtanje loga u uvodu heroja, prema Klingovu klipu materijali/intro-video/klip-1-logo.mp4 (24 fps, kadrovi 4–89).
 * Vrijeme je u KADROVIMA KLIPA (f), pa se raspored može usporediti s klipom kadar po kadar; hero.tsx f veže uz skrol.
 *
 * Što se vidi u klipu (i ovdje):
 *   - „olovka od svjetla“ prvo povuče TANKU nit, a puna crta nadebljava iza nje s malim zaostatkom, pa je svjež dio
 *     uvijek tanji od smirenog (klin od niti prema punoj crti);
 *   - na vrhu poteza je svijetla točka s mekim sjajem, a iza nje kratak kometni trag sjaja oko svježeg dijela;
 *     kad olovka stane na kraju poteza, sjaj se ugasi na mjestu;
 *   - redoslijed: gornja crta slijeva nadesno preko cijele širine (vrh „7“ i vrh E), pad „7“, lijeva crta E odozgo,
 *     donja crta E (bez podizanja olovke), srednja crta E, desna okomita ODOZDO prema gore;
 *   - natpis ulazi slijeva nadesno, svako slovo iz mekog u oštro, dok se crta desna okomita.
 *
 * Kako je složeno (components/hero-logo.tsx): logo je JEDAN ispunjeni oblik (lib/logo-shape.ts, precrtan iz pravog
 * loga). Niti, pune crte i slova crtaju samo MASKU koja taj oblik otkriva, pa nikad ne bojaju preko njega i spojevi
 * ne mogu imati šav. Kad je crtanje gotovo (DRAW_END), maska se makne: ostaje čisti oblik, isti kao pravi logo.
 * Svjetlo (točka olovke, trag, meka slova) i nit preko razmaka između „7“ i E su poseban sloj IZNAD oblika; kad nema
 * što svijetliti, taj sloj je isključen (display none). Svakim od tih svojstava upravlja samo ova funkcija (ne i
 * GSAP), pa ništa ne može ostati upaljeno nakon skrola natrag.
 */

export type Pt = readonly [number, number];

/** Debljina niti (maska i vidljiva nit), u jedinicama loga. */
export const HAIR_W = 5;

// sredine poteza (izmjereni rubovi pravog loga)
const Y_TOP = (GEO.top + GEO.bar) / 2;
const X_T = (GEO.tStemL + GEO.tStemR) / 2;
const X_E = (GEO.eL + GEO.eR) / 2;
const Y_MID = (GEO.midT + GEO.midB) / 2;
const Y_BOT = (GEO.botT + GEO.bottom) / 2;
const X_I = (GEO.iL + GEO.iR) / 2;
const X_BOT = (GEO.botRT + GEO.botRB) / 2;
const n2 = (v: number) => Math.round(v * 100) / 100;

type Ease = "inOut" | "in" | "out";
const EASE: Record<Ease, (t: number) => number> = {
  inOut: (t) => 0.5 - Math.cos(Math.PI * t) / 2,
  in: (t) => 1 - Math.cos((Math.PI * t) / 2),
  out: (t) => Math.sin((Math.PI * t) / 2),
};

/**
 * Potezi olovke: od a do b između kadrova f0 i f1 (izmjereno u klipu). `joined`: nastavlja prethodni potez bez
 * podizanja olovke (kut E dolje lijevo), pa prethodni završava ubrzano, a ovaj počinje punom brzinom.
 */
const PEN: { a: Pt; b: Pt; f0: number; f1: number; ease: Ease; joined?: boolean }[] = [
  { a: [GEO.tLeft, Y_TOP], b: [GEO.eTopR, Y_TOP], f0: 4, f1: 16, ease: "inOut" },
  { a: [X_T, Y_TOP], b: [X_T, GEO.tBottom], f0: 17.5, f1: 27, ease: "inOut" },
  { a: [X_E, Y_TOP], b: [X_E, Y_BOT], f0: 31, f1: 39.5, ease: "in" },
  { a: [X_E, Y_BOT], b: [X_BOT, Y_BOT], f0: 39.5, f1: 44.5, ease: "out", joined: true },
  { a: [GEO.eR, Y_MID], b: [GEO.midR, Y_MID], f0: 47, f1: 57, ease: "inOut" },
  { a: [X_I, GEO.iBottom], b: [X_I, GEO.iTop], f0: 58, f1: 69, ease: "inOut" },
];
/** Udio prvog poteza (gornja crta) na kojem je olovka u točki x. */
const u0 = (x: number) => (x - PEN[0].a[0]) / (PEN[0].b[0] - PEN[0].a[0]);

/** Niti (maska): put i potez olovke koji ga vodi, s dijelom puta olovke [u0, u1] koji pokriva. */
export const HAIRS: { d: string; pen: number; u0: number; u1: number }[] = [
  { d: `M${GEO.tLeft} ${n2(Y_TOP)}H${n2(GEO.tStemR + 1)}`, pen: 0, u0: 0, u1: u0(GEO.tStemR + 1) },
  { d: `M${n2(GEO.eL - 1)} ${n2(Y_TOP)}H${GEO.eTopR}`, pen: 0, u0: u0(GEO.eL - 1), u1: 1 },
  { d: `M${n2(X_T)} ${n2(Y_TOP)}V${GEO.tBottom}`, pen: 1, u0: 0, u1: 1 },
  { d: `M${n2(X_E)} ${n2(Y_TOP)}V${n2(Y_BOT)}`, pen: 2, u0: 0, u1: 1 },
  { d: `M${n2(X_E)} ${n2(Y_BOT)}H${n2(X_BOT)}`, pen: 3, u0: 0, u1: 1 },
  { d: `M${GEO.eR} ${n2(Y_MID)}H${GEO.midR}`, pen: 4, u0: 0, u1: 1 },
  { d: `M${n2(X_I)} ${GEO.iBottom}V${GEO.iTop}`, pen: 5, u0: 0, u1: 1 },
];

/**
 * Nit preko razmaka između „7“ i E (vidljiva, u sloju svjetla): olovka u klipu tu ne staje, pa nit nakratko spoji
 * dvije crte. Potpuno nestane (NIT_FADE) prije sljedećeg poteza (pad „7“ počinje na f 17,5, njegov sjaj na 16,5);
 * u gotovom logu je nema.
 */
export const NIT = { d: `M${GEO.tStemR} ${n2(Y_TOP)}H${GEO.eL}`, u0: u0(GEO.tStemR), u1: u0(GEO.eL) };
const NIT_FADE: [number, number] = [13, 16.5];

/**
 * Pune crte (maska): kad nadebljavaju, [f0, f1] (ease inOut); svaka kasni za olovkom 2–3 kadra, pa nikad ne prestigne
 * nit. Maska je šira od crte (w; okomite su 35,7, vodoravne 30 jedinica) i prelazi njezine krajeve, pa je pokrije
 * cijelu. Desni rub maske lijeve crte E stoji na rubu crte (+0,6), da ne otkrije početak srednje crte prije vremena;
 * donja i srednja crta E počinju u sredini lijeve crte, pa je preklapaju (nema reza na spoju). Vrh E nadebljava dok
 * olovka crta pad „7“ (kao u klipu).
 */
export const BODIES: { d: string; w: number; f0: number; f1: number }[] = [
  { d: `M${n2(GEO.tLeft - 4)} ${n2(Y_TOP)}H${n2(GEO.tStemR + 3)}`, w: 40, f0: 14, f1: 18.5 },
  { d: `M${n2(X_T)} ${n2(GEO.top - 4)}V${n2(GEO.tBottom + 4)}`, w: 40, f0: 23.5, f1: 31 },
  { d: `M${n2(GEO.eL - 3)} ${n2(Y_TOP)}H${n2(GEO.eTopR + 3)}`, w: 40, f0: 28.5, f1: 32 },
  { d: `M${n2(GEO.eR + 0.6 - 20)} ${n2(GEO.top - 4)}V${n2(GEO.bottom + 4)}`, w: 40, f0: 34.5, f1: 41 },
  { d: `M${n2(X_E)} ${n2(Y_BOT)}H${n2(GEO.botRT + 3)}`, w: 40, f0: 42, f1: 46.5 },
  { d: `M${n2(X_E)} ${n2(Y_MID)}H${n2(GEO.midR + 3)}`, w: 36, f0: 52, f1: 61 },
  { d: `M${n2(X_I)} ${n2(GEO.iBottom + 4)}V${n2(GEO.iTop - 4)}`, w: 40, f0: 62, f1: 72 },
];

/** Maska slova: pravokutnik oko slova (razmak između slova je barem 25 jedinica). */
export const LETTER_BOX = { y: 900, h: 85, pad: 3 };

/** Natpis: slovo i ulazi od LETTER_AT + i × LETTER_STEP i traje LETTER_DUR kadrova (u klipu 62–88). */
const LETTER_AT = 62.5;
const LETTER_STEP = 1.45;
const LETTER_DUR = 7;

/** Zadnji kadar crtanja (sve oštro, natpis gotov): od njega nema maske ni svjetla, ostaje samo ispunjeni logo. */
export const DRAW_END = 89;

/** Svjetlo, u jedinicama loga: kometni trag (najveća duljina, poluos poprijeko) i gašenje na kraju poteza. */
const TRAIL_MAX = 300;
const TRAIL_RY = 78;
const PEN_R = 58;
const FADE_IN = 1;
const FADE_OUT = 3.5;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (t: number) => t * t * (3 - 2 * t);
const inOut = EASE.inOut;
const penT = (f: number, i: number) => EASE[PEN[i].ease](clamp01((f - PEN[i].f0) / (PEN[i].f1 - PEN[i].f0)));
const segLen = (i: number) => Math.hypot(PEN[i].b[0] - PEN[i].a[0], PEN[i].b[1] - PEN[i].a[1]);
const dash = (p: number) => (1 - clamp01(p)).toFixed(4);

/** Elipsa kometnog traga: kraj na vrhu olovke, duljina L iza njega (u smjeru poteza). */
function placeTrail(e: SVGEllipseElement, tipX: number, tipY: number, i: number, L: number) {
  const s = PEN[i];
  const len = segLen(i);
  const ux = (s.b[0] - s.a[0]) / len, uy = (s.b[1] - s.a[1]) / len;
  if (L <= 1) {
    e.setAttribute("rx", "0");
    return;
  }
  const cx = tipX - ux * (L / 2), cy = tipY - uy * (L / 2);
  const angle = (Math.atan2(uy, ux) * 180) / Math.PI;
  e.setAttribute("cx", cx.toFixed(1));
  e.setAttribute("cy", cy.toFixed(1));
  e.setAttribute("rx", (L / 2 + PEN_R * 0.3).toFixed(1));
  e.setAttribute("ry", String(TRAIL_RY));
  e.setAttribute("transform", `rotate(${angle.toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)})`);
}

/** Veže elemente iz components/hero-logo.tsx i vraća render(f). */
export function logoDrawer(svg: SVGSVGElement) {
  const q = <T extends Element>(s: string) => Array.from(svg.querySelectorAll<T>(s));
  const hairs = q<SVGPathElement>(".logo-hair");
  const bodies = q<SVGPathElement>(".logo-body");
  const letterMasks = q<SVGRectElement>(".logo-letter");
  const soft = q<SVGPathElement>(".logo-letter-soft");
  const core = svg.querySelector<SVGGElement>(".logo-core")!;
  const maskRef = core.getAttribute("mask")!;
  const light = svg.querySelector<SVGGElement>(".logo-light")!;
  const glow = svg.querySelector<SVGGElement>(".logo-glow")!;
  const nit = svg.querySelector<SVGPathElement>(".logo-nit")!;
  const pens = q<SVGCircleElement>(".logo-pen");
  const [trail, trailCorner] = q<SVGEllipseElement>(".logo-trail");

  return function render(f: number) {
    // maska samo dok se crta; poslije ostaje čisti ispunjeni oblik
    const drawing = f < DRAW_END;
    if (drawing !== core.hasAttribute("mask")) {
      if (drawing) core.setAttribute("mask", maskRef);
      else core.removeAttribute("mask");
    }

    HAIRS.forEach((h, i) => {
      hairs[i].style.strokeDashoffset = dash((penT(f, h.pen) - h.u0) / (h.u1 - h.u0));
    });
    BODIES.forEach((b, i) => {
      bodies[i].style.strokeDashoffset = dash(inOut(clamp01((f - b.f0) / (b.f1 - b.f0))));
    });

    // nit preko razmaka: crta se s gornjom crtom, gasi se prije pada „7“
    const nitAlpha = 1 - smooth(clamp01((f - NIT_FADE[0]) / (NIT_FADE[1] - NIT_FADE[0])));
    const nitDrawn = clamp01((penT(f, 0) - NIT.u0) / (NIT.u1 - NIT.u0));
    const nitOn = nitAlpha > 0 && nitDrawn > 0;
    nit.style.strokeDashoffset = dash(nitDrawn);
    nit.setAttribute("opacity", nitOn ? nitAlpha.toFixed(3) : "0");

    // olovka: zadnji potez koji je počeo (ili samo što nije); sjaj se pali kratko prije, a gasi na kraju poteza
    let i = -1;
    for (let k = 0; k < PEN.length; k++) if (f >= PEN[k].f0 - (PEN[k].joined ? 0 : FADE_IN)) i = k;
    let alpha = 0;
    if (i >= 0) {
      const s = PEN[i];
      const nextJoined = PEN[i + 1]?.joined;
      const fadeIn = s.joined ? 1 : smooth(clamp01((f - (s.f0 - FADE_IN)) / FADE_IN));
      const fadeOut = nextJoined ? 1 : 1 - smooth(clamp01((f - s.f1) / FADE_OUT));
      alpha = Math.min(fadeIn, fadeOut);
    }
    glow.setAttribute("opacity", alpha.toFixed(3));
    if (alpha > 0) {
      const s = PEN[i];
      const t = penT(f, i);
      const x = s.a[0] + (s.b[0] - s.a[0]) * t;
      const y = s.a[1] + (s.b[1] - s.a[1]) * t;
      for (const p of pens) {
        p.setAttribute("cx", x.toFixed(1));
        p.setAttribute("cy", y.toFixed(1));
      }
      const drawn = segLen(i) * t;
      placeTrail(trail, x, y, i, Math.min(drawn, TRAIL_MAX));
      // iza kuta (spojeni potez): ostatak traga na prethodnom potezu, kraj u kutu, skraćuje se kako olovka odmiče
      if (s.joined) placeTrail(trailCorner, s.a[0], s.a[1], i - 1, Math.max(0, TRAIL_MAX - drawn));
      else trailCorner.setAttribute("rx", "0");
    }

    let softOn = false;
    letterMasks.forEach((m, k) => {
      const t = clamp01((f - (LETTER_AT + k * LETTER_STEP)) / LETTER_DUR);
      // meko slovo (sjaj) naraste u prvih 40 %, pa nestane dok oštro preuzme
      const sOp = t < 0.4 ? smooth(t / 0.4) * 0.75 : 0.75 * (1 - smooth((t - 0.4) / 0.6));
      m.setAttribute("opacity", smooth(clamp01((t - 0.25) / 0.75)).toFixed(3));
      soft[k].setAttribute("opacity", sOp.toFixed(3));
      if (sOp > 0) softOn = true;
    });

    // sloj svjetla postoji samo dok nešto svijetli
    light.setAttribute("display", alpha > 0 || nitOn || softOn ? "inline" : "none");
  };
}
