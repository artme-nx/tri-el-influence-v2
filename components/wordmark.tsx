import { LETTERS } from "@/lib/logo-shape";

/**
 * Natpis „TRI EL INFLUENCE“ iz pravog loga, kao crtež: 14 slova precrtanih iz materijali/logo-tri-el-influence.webp
 * (lib/logo-shape.ts, ista datoteka kao monogram; generira je scripts/trace-logo.mjs). Slova stoje točno na mjestu
 * iz loga, pa je i razmak slova (tracking) onaj iz loga. Kad stigne vektorski logo, mijenja se samo lib/logo-shape.ts.
 *
 * Okvir crteža je visina slova (vrh i dno slova T); okrugla slova (C, U) malo prelaze, pa CSS drži overflow: visible.
 * Visinu i podebljanje za malu veličinu daje CSS (.wordmark, tokeni --nav-word-cap i --nav-word-bold).
 */
const D = LETTERS.map((l) => l.d).join("");

function bounds(d: string) {
  const n = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  const xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}
const ALL = bounds(D);
const CAP = bounds(LETTERS[0].d); // T: ravan vrh i dno = visina slova
const VIEWBOX = [ALL.x0, CAP.y0, ALL.x1 - ALL.x0, CAP.y1 - CAP.y0].map((v) => Math.round(v * 100) / 100).join(" ");

export function Wordmark({ label = "TRI EL INFLUENCE" }: { label?: string }) {
  return (
    <svg viewBox={VIEWBOX} className="wordmark" fill="currentColor" role="img" aria-label={label} focusable="false">
      <path d={D} fillRule="evenodd" />
    </svg>
  );
}
