"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { GALERIJA } from "@/lib/site";
import { cssNumber } from "@/lib/motion";
import { addSnap, labelY, pausePx, runPx } from "@/lib/snap";
import type { ImageName } from "@/lib/utils";
import { Picture } from "../picture";

gsap.registerPlugin(ScrollTrigger);

const MQ_MOTION = "(prefers-reduced-motion: no-preference)";
const MQ_REDUCE = "(prefers-reduced-motion: reduce)";
const SIZES = "(min-width: 64rem) 50vw, 84vw";

/**
 * GALERIJA kadar 2 · DOGAĐAJI — okomiti stog kartica 16 : 10 u perspektivi. Srednja kartica je ravna, najveća,
 * oštra i potpuno svijetla; one iznad i ispod nagnute su (rotateX), manje, mutne i tamnije, s manjim radijusom.
 * Mutnoća i tama su pripremljena mutna inačica i sloj boje podloge koji se samo pretapaju (opacity), pa se
 * animira isključivo transform i opacity (z-index samo određuje koja je kartica ispred). Položaj svake kartice računa se iz jednog broja c (koja je kartica
 * u sredini, s decimalama); stog je zatvorena petlja, pa kad svih šest prođe kroz sredinu (c = 0 → 6),
 * raspored je isti kao na početku; tu kadar stoji u zastoju (--pause, lib/snap.ts), pa sljedeći kadar klizne preko.
 * Uski ekran (globals.css): „Galerija“ i popis su iznad stoga, „više od pogleda“ i mjesto ispod njega; stog dobije
 * samo prostor između (kartica najviše 70 % njegove visine, maska rubova bez ponavljanja), pa tekst nikad nije iza kartica.
 * Uz smanjeno kretanje: završno stanje (prva kartica u sredini), bez pina. Bez JS-a: obična mreža kartica.
 */
export function Dogadaji() {
  const ref = useRef<HTMLDivElement>(null);
  const { dogadaji } = GALERIJA;

  useEffect(() => {
    const root = ref.current;
    const stack = root?.querySelector<HTMLElement>(".dogadaji__stack");
    if (!root || !stack) return;
    const cards = Array.from(stack.querySelectorAll<HTMLElement>(".dogadaji__card"));
    const soft = cards.map((c) => c.querySelector<HTMLElement>(".dogadaji__soft")!);
    const n = cards.length;
    const half = n / 2;
    const clamp01 = gsap.utils.clamp(0, 1);
    // položaj na petlji: -n/2 … n/2 (kartica na samom kraju je prozirna, pa preskok s kraja na kraj nije vidljiv)
    const wrap = (v: number) => ((((v + half) % n) + n) % n) - half;

    let geo: { h: number; tilt: number; side: number; gap: number; persp: number } | null = null;
    const measure = () => ({
      h: cards[0].offsetHeight,
      tilt: cssNumber("--dogadaji-tilt", 32),
      side: cssNumber("--dogadaji-side-scale", 0.88),
      gap: cssNumber("--dogadaji-spacing", 0.74),
      persp: cssNumber("--dogadaji-perspective", 1400),
    });
    const state = { c: 0 };
    const render = () => {
      const g = (geo ??= measure());
      cards.forEach((card, i) => {
        const p = wrap(i - state.c);
        const a = Math.min(Math.abs(p), 1);
        // svaka kartica ima svoju perspektivu (ravan sloj), a redoslijed slaganja ide po udaljenosti od sredine:
        // tako se nagnute kartice ne presijecaju u zajedničkom 3D prostoru
        gsap.set(card, {
          y: p * g.gap * g.h,
          rotationX: -Math.sign(p) * a * g.tilt,
          scale: 1 - (1 - g.side) * a,
          transformPerspective: g.persp,
          autoAlpha: clamp01((1.8 - Math.abs(p)) / 0.6),
          zIndex: 10 - Math.round(Math.abs(p) * 2),
        });
        gsap.set(soft[i], { opacity: a });
      });
    };
    const reset = () => (geo = null);
    ScrollTrigger.addEventListener("refreshInit", reset);
    window.addEventListener("resize", reset);

    const mm = gsap.matchMedia();
    mm.add(MQ_MOTION, () => {
      // jedan korak = jedna kartica kroz sredinu; kratko zadržavanje dok je kartica u sredini
      const STEP = 0.5;
      const HOLD = 0.12;
      const stage = root.querySelector<HTMLElement>(".kadar__stage") ?? root;
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root,
          start: "top top",
          // vožnja (--dogadaji-scroll) = petlja; iza nje zastoj i prekrivanje (visina kadra, globals.css)
          end: () => `+=${runPx(root, stage)}`,
          scrub: true,
          invalidateOnRefresh: true,
          onRefresh: render,
        },
      });
      tl.to({}, { duration: HOLD });
      for (let k = 1; k <= n; k++) {
        tl.to(state, { c: k, duration: STEP, ease: "power1.inOut", onUpdate: render }, HOLD + (k - 1) * (STEP + HOLD));
      }
      // snap: početak kadra (prva kartica u sredini), svaka sljedeća kartica u sredini (sredina zadržavanja) i zastoj
      // nakon petlje (opet prva kartica)
      for (let k = 1; k < n; k++) tl.addLabel(`k${k}`, k * (STEP + HOLD) + HOLD / 2);
      const offSnap = addSnap(() => {
        const end = tl.scrollTrigger?.end ?? NaN;
        return [
          { y: tl.scrollTrigger?.start ?? NaN, name: "događaji: početak (kartica 1)" },
          ...Array.from({ length: n - 1 }, (_, i) => ({ y: labelY(tl, `k${i + 1}`), name: `događaji: kartica ${i + 2}` })),
          { y: end, end: end + pausePx(), name: "događaji: zastoj (nakon petlje)" },
        ];
      });
      render();
      return offSnap;
    });
    mm.add(MQ_REDUCE, () => {
      state.c = 0;
      render();
    });
    return () => {
      ScrollTrigger.removeEventListener("refreshInit", reset);
      window.removeEventListener("resize", reset);
      mm.revert();
      gsap.set(cards, { clearProps: "all" });
      gsap.set(soft, { clearProps: "opacity" });
    };
  }, []);

  return (
    <div ref={ref} className="kadar kadar--pin kadar--dogadaji">
      <div className="kadar__stage dogadaji">
        <div className="dogadaji__head">
          <h2 id="galerija-naslov" className="dogadaji__title">
            Galerija
          </h2>
          <ul className="dogadaji__tags">
            {dogadaji.tags.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
        <p className="dogadaji__side">
          {dogadaji.side.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </p>
        <p className="dogadaji__place">
          {dogadaji.place.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </p>
        <ul className="dogadaji__stack">
          {dogadaji.cards.map((c) => (
            <li key={c.img} className="dogadaji__card">
              <Picture name={c.img} alt={c.alt} sizes={SIZES} className="dogadaji__sharp" imgClassName="dogadaji__img" />
              <span className="dogadaji__soft" aria-hidden="true">
                <Picture name={`${c.img}-mutno` as ImageName} alt="" sizes={SIZES} className="dogadaji__pic" imgClassName="dogadaji__img" />
                <span className="dogadaji__shade" />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
