import INTRO from "./intro.json";
import { asset } from "./utils";

/**
 * Hod na zebri (uvod heroja) kao niz slika na canvasu: skrol bira kadar, canvas ga crta u okviru 9 : 16
 * (cover, DPR najviše 2). Kadrovi: public/intro/{d,m}/000…059.webp (scripts/intro-frames.mjs), već izrezani na 9 : 16.
 * Skup se bira prema stvarnoj širini okvira u pikselima uređaja: do 760 px mobilni (720 × 1280), iznad desktop (1080 × 1920).
 *
 * Učitavanje: prvi kadar (on je i zadnja slika feeda), svaki 8. i zadnji odmah, ostali redom u pozadini (do 6
 * istodobno). Kadar koji skrol traži, a još nije učitan, ide na početak reda; dok ne stigne, crta se najbliži učitani.
 * Crtanje je samo u requestAnimationFrame i samo kad se promijeni kadar ili veličina.
 */

export type IntroSet = "desktop" | "mobile";

const COUNT = INTRO.count;
const CONCURRENCY = 6;
const MOBILE_MAX = 760;

const pad = (i: number) => String(i).padStart(3, "0");

export function pickSet(cssWidth: number): IntroSet {
  return cssWidth * Math.min(window.devicePixelRatio || 1, 2) <= MOBILE_MAX ? "mobile" : "desktop";
}

export class IntroPlayer {
  private ctx: CanvasRenderingContext2D;
  private set: (typeof INTRO)["desktop"];
  private images: (HTMLImageElement | null)[] = new Array(COUNT).fill(null);
  private queue: number[] = [];
  private inFlight = new Set<number>();
  private target = 0;
  private drawn = -1;
  private dirty = true;
  private raf = 0;
  private size = { w: 0, h: 0, dpr: 1 };
  private observer: ResizeObserver;
  private destroyed = false;
  private firstBatch = new Set<number>();

  constructor(
    private canvas: HTMLCanvasElement,
    which: IntroSet,
  ) {
    this.ctx = canvas.getContext("2d", { alpha: false })!;
    this.set = INTRO[which];
    this.observer = new ResizeObserver(([entry]) => {
      const box = entry.contentRect;
      this.size = { w: box.width, h: box.height, dpr: Math.min(window.devicePixelRatio || 1, 2) };
      this.dirty = true;
      this.schedule();
    });
    this.observer.observe(canvas);
    this.load();
  }

  /** Zatraži kadar (0 … COUNT - 1, zaokružuje se). */
  setFrame(i: number) {
    const f = Math.min(COUNT - 1, Math.max(0, Math.round(i)));
    if (f === this.target) return;
    this.target = f;
    if (!this.images[f] && !this.inFlight.has(f)) {
      this.queue = [f, ...this.queue.filter((q) => q !== f)];
      this.pump();
    }
    this.schedule();
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.observer.disconnect();
    this.queue = [];
    this.images = [];
  }

  private load() {
    const first = [0];
    for (let i = 8; i < COUNT - 1; i += 8) first.push(i);
    first.push(COUNT - 1);
    this.firstBatch = new Set(first);
    this.queue = [...first, ...Array.from({ length: COUNT }, (_, i) => i).filter((i) => !first.includes(i))];
    this.pump();
  }

  private pump() {
    while (!this.destroyed && this.inFlight.size < CONCURRENCY && this.queue.length) {
      const i = this.queue.shift()!;
      if (this.images[i] || this.inFlight.has(i)) continue;
      this.inFlight.add(i);
      const img = new Image();
      img.decoding = "async";
      if (!this.firstBatch.has(i)) img.fetchPriority = "low";
      img.src = asset(`${this.set.dir}/${pad(i)}.webp`);
      img
        .decode()
        .then(() => {
          if (this.destroyed) return;
          this.images[i] = img;
          if (i === 0) performance.mark("intro:prvi-kadar");
          if (this.firstBatch.delete(i) && this.firstBatch.size === 0) performance.mark("intro:prvi-skup");
          if (this.images.every(Boolean)) performance.mark("intro:svi-kadrovi");
          if (this.drawn < 0 || Math.abs(i - this.target) < Math.abs(this.drawn - this.target)) this.schedule();
        })
        .catch(() => {
          /* kadar nije stigao: crta se najbliži učitani */
        })
        .finally(() => {
          this.inFlight.delete(i);
          this.pump();
        });
    }
  }

  private nearest(i: number) {
    if (this.images[i]) return i;
    for (let d = 1; d < COUNT; d++) {
      if (i - d >= 0 && this.images[i - d]) return i - d;
      if (i + d < COUNT && this.images[i + d]) return i + d;
    }
    return -1;
  }

  private schedule() {
    if (!this.raf && !this.destroyed) this.raf = requestAnimationFrame(this.draw);
  }

  private draw = () => {
    this.raf = 0;
    const { w, h, dpr } = this.size;
    if (!w || !h) return;
    const frame = this.nearest(this.target);
    if (frame < 0) return;
    if (!this.dirty && frame === this.drawn) return;
    const cw = Math.round(w * dpr);
    const ch = Math.round(h * dpr);
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
    }
    // cover (okvir i kadar su oba 9 : 16, pa je to puna površina; zaokruživanje ne ostavlja rub)
    const k = Math.max(cw / this.set.w, ch / this.set.h);
    const dw = this.set.w * k;
    const dh = this.set.h * k;
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = "high";
    this.ctx.drawImage(this.images[frame]!, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    this.drawn = frame;
    this.dirty = false;
  };
}
