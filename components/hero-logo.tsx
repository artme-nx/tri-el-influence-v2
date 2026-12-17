import { BODIES, HAIRS, HAIR_W, LETTER_BOX, NIT } from "@/lib/logo-draw";
import { GEO, LETTERS, MONO } from "@/lib/logo-shape";

/**
 * Logo za uvod heroja (monogram + natpis), JEDAN ispunjeni oblik iz lib/logo-shape.ts: precrtan iz pravog loga
 * (materijali/logo-tri-el-influence.webp), pa je gotov logo isti kao pravi. Jedinice su jedinice loga (1 jedinica =
 * 1 px slike loga; ishodište je gornji lijevi kut monograma, na slici x 29, y 617).
 *
 * Slojevi, odozdo (crtanje vodi lib/logo-draw.ts, prema Klingovu klipu):
 *   1. bljesak (.hero__bloom): isti oblik s mekim sjajem; vidi se samo kratko, kad je logo gotov
 *   2. oblik (.logo-core): ispunjeni logo pod maskom (#logo-mask). Maska su niti i pune crte (stroke-dashoffset,
 *      pathLength 1) i pravokutnik po slovu (prozirnost); ona samo otkriva oblik, nikad ne boja preko njega.
 *      Kad je crtanje gotovo, maska se makne.
 *   3. svjetlo (.logo-light), IZNAD oblika: nit preko razmaka između „7“ i E, točka olovke i kometni trag
 *      (radijalni gradijenti, bez filtera) i meka slova (zamućena kopija); isključeno kad ništa ne svijetli.
 * Cijeli logo (svg) izlazi kao jedna cjelina; desna okomita (I) u istom trenutku prelazi u okvir ekrana
 * (RIGHT_STROKE, components/hero.tsx), a oblik se tada zamijeni istim oblikom bez nje (LOGO_D.rest).
 */
const LETTERS_D = LETTERS.map((l) => l.d).join("");
export const LOGO_D = {
  full: MONO.t + MONO.e + MONO.i + LETTERS_D,
  rest: MONO.t + MONO.e + LETTERS_D,
};

/** viewBox loga (x, y, širina, visina) */
export const LOGO_VIEWBOX = [-2, -2, 1002, 978] as const;
/** Desna okomita (I) u jedinicama loga, izmjerena na pravom logu: iz nje naraste okvir. */
export const RIGHT_STROKE = { x: GEO.iL, y: GEO.iTop, w: GEO.iR - GEO.iL, h: GEO.iBottom - GEO.iTop };

export function HeroLogo() {
  return (
    <svg className="hero__logo" viewBox={LOGO_VIEWBOX.join(" ")} aria-hidden="true" focusable="false">
      <defs>
        {/* točka svjetla: mala svijetla jezgra i širok mekan halo (svjetlo je bijelo kao crta; jačinu nosi prozirnost) */}
        <radialGradient id="logo-pen-core">
          <stop offset="0" stopColor="currentColor" stopOpacity="1" />
          <stop offset="0.2" stopColor="currentColor" stopOpacity="0.75" />
          <stop offset="0.55" stopColor="currentColor" stopOpacity="0.18" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="logo-pen-halo">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.3" />
          <stop offset="0.3" stopColor="currentColor" stopOpacity="0.14" />
          <stop offset="0.65" stopColor="currentColor" stopOpacity="0.04" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
        {/* trag: izdužen mekan sjaj oko svježeg dijela crte */}
        <radialGradient id="logo-trail-glow">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.26" />
          <stop offset="0.4" stopColor="currentColor" stopOpacity="0.11" />
          <stop offset="0.75" stopColor="currentColor" stopOpacity="0.025" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
        {/* meka slova natpisa i bljesak: zamućene kopije (statičan filter; mijenja se samo prozirnost) */}
        <filter id="logo-soft" x="-10%" y="-60%" width="120%" height="220%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        {/* bljesak: uzak sjaj uz crtu i širi mekan oko nje (kao u klipu, kad je logo gotov) */}
        <filter id="logo-bloom" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="near" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="26" result="far" />
          <feMerge>
            <feMergeNode in="far" />
            <feMergeNode in="near" />
          </feMerge>
        </filter>
        {/* maska crtanja (alfa): sve je neprozirno (currentColor), jačinu nosi dashoffset i prozirnost slova */}
        <mask
          id="logo-mask"
          maskUnits="userSpaceOnUse"
          x={LOGO_VIEWBOX[0] - 30}
          y={LOGO_VIEWBOX[1] - 30}
          width={LOGO_VIEWBOX[2] + 60}
          height={LOGO_VIEWBOX[3] + 60}
          style={{ maskType: "alpha" }}
        >
          <g fill="none" stroke="currentColor" strokeLinecap="butt">
            {HAIRS.map((h) => (
              <path key={h.d} d={h.d} pathLength={1} strokeWidth={HAIR_W} className="logo-hair" />
            ))}
            {BODIES.map((b) => (
              <path key={b.d} d={b.d} pathLength={1} strokeWidth={b.w} className="logo-body" />
            ))}
          </g>
          <g fill="currentColor">
            {LETTERS.map((l) => (
              <rect
                key={l.d}
                className="logo-letter"
                x={l.x0 - LETTER_BOX.pad}
                y={LETTER_BOX.y}
                width={l.x1 - l.x0 + 2 * LETTER_BOX.pad}
                height={LETTER_BOX.h}
                opacity="0"
              />
            ))}
          </g>
        </mask>
      </defs>

      <g className="hero__bloom" filter="url(#logo-bloom)">
        <use href="#logo-shape" stroke="currentColor" strokeWidth={8} strokeLinejoin="miter" />
      </g>

      <g className="logo-core" mask="url(#logo-mask)">
        <path id="logo-shape" className="logo-shape" d={LOGO_D.full} fill="currentColor" fillRule="evenodd" />
      </g>

      <g className="logo-light" display="none">
        <path className="logo-nit" d={NIT.d} pathLength={1} fill="none" stroke="currentColor" strokeWidth={HAIR_W} opacity="0" />
        <g className="logo-glow" opacity="0">
          <ellipse className="logo-trail" fill="url(#logo-trail-glow)" rx="0" ry="0" />
          <ellipse className="logo-trail" fill="url(#logo-trail-glow)" rx="0" ry="0" />
          <circle className="logo-pen" r="150" fill="url(#logo-pen-halo)" />
          <circle className="logo-pen" r="34" fill="url(#logo-pen-core)" />
        </g>
        <g filter="url(#logo-soft)" fill="currentColor">
          {LETTERS.map((l) => (
            <path key={l.d} d={l.d} className="logo-letter-soft" fillRule="evenodd" opacity="0" />
          ))}
        </g>
      </g>
    </svg>
  );
}
