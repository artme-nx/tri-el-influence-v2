"use client";

import { useEffect } from "react";
import { getLenis } from "./smooth-scroll";
import { enterY, snapPoints } from "@/lib/snap";
import { MQ_REDUCE } from "@/lib/motion";

/** Odgoda nakon zadnjeg pokreta skrola (s). */
const DELAY = 0.15;
/** Trajanje dovoženja: MIN + K s po visini ekrana, najviše MAX (s). */
const MIN = 0.5;
const K = 0.4;
const MAX = 1.1;
/** power2.out */
const ease = (t: number) => 1 - (1 - t) * (1 - t);
/**
 * Unutar duge scene (između dva koraka) treba stati blizu točke (udio visine ekrana): naprijed (u smjeru skrola)
 * dalje, natrag samo malo. U prijelazu iza zastoja (sljedeća sekcija klizne preko ili gurne) natrag samo BEHIND,
 * inače uvijek naprijed u sljedeću sekciju.
 */
const AHEAD = 0.6;
const BEHIND = 0.12;
/** Već stoji u zastoju ili na točki (px). */
const AT = 2;

/**
 * SNAP SEKCIJA. Kad skrol stane (DELAY nakon zadnjeg događaja skrola, prst nije na ekranu), stranica se mekano
 * doveze u zastoj najbliže sekcije (lib/snap.ts). Stanak u zastoju ili u slobodnom dijelu duge sekcije ostaje gdje
 * jest. Stanak u prijelazu između dvije sekcije dovozi u sljedeću (u smjeru skrola) ili, ako je prijelaz tek
 * počeo, natrag; unutar duge scene samo do bliskog koraka. Dok posjetitelj skrola nikad ne vuče: točka se
 * traži tek kad je sve stalo, a svaki novi kotačić, dodir, tipka ili klik odmah prekida dovoženje.
 * Pokret ide kroz Lenis (isti sat kao ScrollTrigger), pa nema skoka ni borbe dvaju skrolova. Ugrađeni `snap`
 * ScrollTriggera ovdje se ne koristi: on pomiče prozor mimo Lenisa (Lenis bi zatim skočio natrag na svoj cilj) i
 * vezan je uz jedan okidač, a točke su raspoređene po cijeloj stranici.
 * Smanjeno kretanje (nema Lenisa): bez snapa.
 */
export function SectionSnap() {
  useEffect(() => {
    const reduce = window.matchMedia(MQ_REDUCE);
    let timer = 0;
    let touching = false;
    let pending = false;
    let snapping = false;
    let dir = 1;
    let lastY = window.scrollY;
    let quietUntil = 0;

    const cancel = () => {
      if (!snapping) return;
      snapping = false;
      getLenis()?.reset();
    };

    const settle = () => {
      timer = 0;
      const lenis = getLenis();
      if (!lenis || reduce.matches || lenis.isStopped || snapping) return;
      if (touching) {
        pending = true;
        return;
      }
      // Lenis još vozi kotačić; zadnjih par px lerpa (rep od pola sekunde) ne čeka se
      if (lenis.isScrolling === "smooth" && Math.abs(lenis.targetScroll - lenis.animatedScroll) > 3) return schedule();
      // tipkovnica (Tab) i obrasci: fokus mora ostati u kadru, stranica se ne pomiče sama
      if (performance.now() < quietUntil) return;
      const active = document.activeElement;
      if (active instanceof HTMLElement && active.matches("input, textarea, select, [contenteditable]")) return;
      if (document.documentElement.classList.contains("has-dialog")) return;

      const y = window.scrollY;
      const vh = window.innerHeight;
      const pts = snapPoints();
      // u zastoju (ili slobodnom dijelu duge sekcije) ili na koraku: stoji
      if (pts.some((p) => y >= p.y - AT && y <= (p.end ?? p.y) + AT)) return;
      const i = pts.findIndex((p) => p.y > y);
      const next = i < 0 ? null : pts[i];
      const prev = i < 0 ? pts[pts.length - 1] : i > 0 ? pts[i - 1] : null;
      // iza zadnje sekcije (footer): slobodno
      if (!next) return;
      const down = dir > 0;
      const behind = down ? prev : next;
      const ahead = down ? next : prev;
      const gap = (p: typeof prev) => (p ? Math.max(p.y - y, y - (p.end ?? p.y)) : Infinity);
      // iza zastoja dolazi samo prijelaz do sljedeće točke (klizne preko / gurne / imena odlete u traku)
      const transition = prev?.end !== undefined;
      let to: number | null = null;
      if (behind && gap(behind) <= BEHIND * vh) to = enterY(behind, !down);
      else if (ahead && (transition || gap(ahead) <= AHEAD * vh)) to = enterY(ahead, down);
      if (to === null || Math.abs(to - y) <= AT) return;
      const dist = Math.abs(to - y) / vh;
      snapping = true;
      lenis.scrollTo(to, {
        duration: Math.min(MAX, MIN + K * dist),
        easing: ease,
        onComplete: () => {
          snapping = false;
          lastY = window.scrollY;
        },
      });
    };

    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, DELAY * 1000);
    };

    const onScroll = () => {
      const y = window.scrollY;
      if (snapping) {
        // netko drugi pomiče stranicu (npr. traka za skrol): prepusti mu
        const lenis = getLenis();
        if (lenis && Math.abs(y - lenis.animatedScroll) > 4) cancel();
        else return;
      }
      if (y !== lastY) dir = y > lastY ? 1 : -1;
      lastY = y;
      schedule();
    };

    // prekid dovoženja: prije Lenisova kotačića (capture), da Lenis ne nastavi prema staroj točki
    const onInput = () => cancel();
    const onTouchStart = () => {
      touching = true;
      cancel();
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length) return;
      touching = false;
      // inercija dodira (iOS) šalje skrol još neko vrijeme; točka se traži tek kad i ona stane
      if (pending) {
        pending = false;
        schedule();
      }
    };
    const onFocus = () => (quietUntil = performance.now() + 800);
    // samo u razvoju: popis točaka za provjeru (konzola: __snapPoints())
    if (process.env.NODE_ENV === "development") Object.assign(window, { __snapPoints: snapPoints });

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onInput, { capture: true, passive: true });
    window.addEventListener("pointerdown", onInput, { capture: true, passive: true });
    window.addEventListener("keydown", onInput, { capture: true });
    window.addEventListener("touchstart", onTouchStart, { capture: true, passive: true });
    window.addEventListener("touchend", onTouchEnd, { capture: true, passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { capture: true, passive: true });
    document.addEventListener("focusin", onFocus);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onInput, { capture: true });
      window.removeEventListener("pointerdown", onInput, { capture: true });
      window.removeEventListener("keydown", onInput, { capture: true });
      window.removeEventListener("touchstart", onTouchStart, { capture: true });
      window.removeEventListener("touchend", onTouchEnd, { capture: true });
      window.removeEventListener("touchcancel", onTouchEnd, { capture: true });
      document.removeEventListener("focusin", onFocus);
    };
  }, []);

  return null;
}
