/**
 * ZASTOJ I SNAP (17. 12.): svaka sekcija, kad sjedne (pozornica poravnata s vrhom ekrana), stoji --pause skrola
 * (desktop 60svh, mobitel 45svh; tokeni --section-hold i --section-hold-sm) i tek onda dolazi sljedeća. Sljedeća sekcija
 * klizne preko prethodne (--cover = 100svh: prethodna ostaje pinana ispod nje) na SVIM veličinama ekrana (od 17. 12.
 * navečer; prije je mobitel gurao). Pozornica viša od ekrana stoji poravnata dnom ([data-stage-fit], globals.css).
 * Iznimke: O nama ulazi preko PAŽNJE vlastitim trakama (--about-in), Kontakt gura O nama. Sve animacije ulaska
 * završe do trenutka kad sekcija sjedne; za vrijeme zastoja se ništa ne miče.
 *
 * Točke snapa:
 *  - ZASTOJ (raspon y … end): sekcija sjedi i miruje. Ako je pozornica viša od ekrana (O nama, Kontakt, na mobitelu
 *    i neke druge), raspon se nastavlja kroz ostatak sekcije: zastoj na početku, pa slobodan skrol (free).
 *  - KORAK (točka y): mirno stanje unutar duge scene (heroj: logo, feed, naslov; događaji: kartice; početak scene).
 * Izvori: scene javljaju točke preko addSnap(); sekcije bez JS-a imaju atribut data-hold (naziv) i data-snap-nav
 * (cilj poveznice iz navigacije), pozornica im je element s data-hold-stage (ili sama sekcija).
 * Točke se računaju tek kad zatrebaju (nakon što skrol stane), pa uvijek vrijede trenutne mjere.
 * Sam pokret vodi components/section-snap.tsx (kroz Lenis).
 */
import type { NavId } from "./site";

export type SnapPoint = {
  /** početak (px skrola): korak ili prvi trenutak zastoja */
  y: number;
  /** kraj zastoja (px skrola); bez njega je točka korak */
  end?: number;
  /** pozornica je viša od ekrana: iza zastoja slobodan skrol do kraja sekcije (raspon to uključuje) */
  free?: boolean;
  /** kratki naziv (za provjeru i ODLUKE.md) */
  name: string;
  /** poveznica iz navigacije (#id) vodi u ovaj zastoj */
  nav?: NavId;
};

/** Koliko duboko u zastoj stranica dođe (udio ekrana), najviše do sredine zastoja. */
export const INSET = 0.1;

type Source = () => SnapPoint[];
const sources = new Set<Source>();

/** Scena javlja svoje točke; vraća funkciju za odjavu (poziva se u čišćenju efekta / matchMedia). */
export function addSnap(source: Source) {
  sources.add(source);
  return () => {
    sources.delete(source);
  };
}

/**
 * Položaj skrola za labelu scrub-vremenske crte (NaN ako crta nema ScrollTrigger ili labele). Računa se ovdje, a ne
 * s ScrollTrigger.labelToScroll(): ta za okidač koji počinje na 0 (heroj) svaki put pozove refresh(), koji crtu
 * na trenutak vrati na početak.
 */
export function labelY(tl: gsap.core.Timeline, label: string) {
  const st = tl.scrollTrigger;
  const at = tl.labels[label];
  if (!st || at === undefined) return NaN;
  return st.start + (at / tl.duration()) * (st.end - st.start);
}

/** Vrh elementa u koordinatama stranice. */
export const topY = (el: Element) => el.getBoundingClientRect().top + window.scrollY;

let probe: HTMLDivElement | null = null;
/** Duljina iz CSS varijable u px (npr. --pause), izmjerena na skrivenom elementu (svh, calc …). */
export function cssPx(name: string) {
  if (!probe || !probe.isConnected) {
    probe = document.createElement("div");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = "position:absolute;top:0;left:0;width:0;visibility:hidden;pointer-events:none";
    document.body.appendChild(probe);
  }
  probe.style.height = `var(${name})`;
  return probe.getBoundingClientRect().height;
}
/** Trenutni zastoj (0 uz smanjeno kretanje). */
export const pausePx = () => cssPx("--pause");
/** Koliko sljedeća sekcija klizne preko ove (visina ekrana; 0 uz smanjeno kretanje ili bez JS-a). */
export const coverPx = () => cssPx("--cover");

/**
 * Pinana scena s vožnjom (heroj, klijenti, rezultati na desktopu, događaji): visina scene = pozornica + vožnja +
 * zastoj + prekrivanje. Vraća duljinu vožnje u px (vremenska crta scene traje točno toliko, zastoj dolazi iza nje).
 */
export const runPx = (scene: HTMLElement, stage: HTMLElement) =>
  Math.max(0, scene.offsetHeight - stage.offsetHeight - pausePx() - coverPx());

/**
 * Zastoj sekcije bez vožnje: počinje kad vrh sekcije dođe na vrh ekrana (pozornica je prvo dijete sekcije) i traje
 * --pause px; viša pozornica se zatim slobodno odskrola do svog kraja (raspon to uključuje).
 */
export function holdAt(scene: HTMLElement, stage: HTMLElement = scene) {
  const y = topY(scene);
  const rest = Math.max(0, stage.offsetHeight - window.innerHeight);
  return { y, end: y + pausePx() + rest, free: rest > 2 };
}

const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;

/** Sve trenutne točke, poredane po položaju; točke na istom mjestu (±2 px) spoje se u jednu. */
export function snapPoints(): SnapPoint[] {
  const all: SnapPoint[] = [];
  sources.forEach((s) => all.push(...s()));
  document.querySelectorAll<HTMLElement>("[data-hold]").forEach((el) => {
    const stage = el.querySelector<HTMLElement>("[data-hold-stage]") ?? el;
    all.push({
      ...holdAt(el, stage),
      name: el.dataset.hold || el.id,
      nav: (el.dataset.snapNav as NavId | undefined) || undefined,
    });
  });
  const max = maxScroll();
  const clamp = (v: number) => Math.round(Math.min(max, Math.max(0, v)));
  const out: SnapPoint[] = [];
  all
    .filter((p) => Number.isFinite(p.y) && (p.end === undefined || Number.isFinite(p.end)))
    .map((p) => ({ ...p, y: clamp(p.y), end: p.end === undefined ? undefined : clamp(p.end) }))
    .sort((a, b) => a.y - b.y)
    .forEach((p) => {
      const prev = out[out.length - 1];
      if (prev && Math.abs(prev.y - p.y) <= 2) {
        prev.nav ??= p.nav;
        prev.free ||= p.free;
        if (p.end !== undefined) prev.end = Math.max(prev.end ?? prev.y, p.end);
        prev.name = `${prev.name} / ${p.name}`;
      } else out.push(p);
    });
  return out;
}

/** Mjesto u koje stranica dođe kad ulazi u točku: korak točno, zastoj INSET ekrana iza početka (ili prije kraja). */
export function enterY(p: SnapPoint, fromAbove: boolean) {
  if (p.end === undefined) return p.y;
  const mid = (p.y + p.end) / 2;
  const inset = INSET * window.innerHeight;
  if (fromAbove) return Math.min(p.y + inset, mid);
  // odozdo u dugu sekciju: na njezin kraj (sadržaj); u obični zastoj malo prije kraja
  return p.free ? p.end : Math.max(p.end - inset, mid);
}

/** Cilj poveznice iz navigacije: zastoj sekcije (null ako ga nema, npr. uz smanjeno kretanje). */
export function navTarget(id: string): number | null {
  const p = snapPoints().find((s) => s.nav === id);
  return p ? Math.round(enterY(p, true)) : null;
}
