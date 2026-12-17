"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { navTarget } from "@/lib/snap";

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;
/** Lenis instanca (null kad je uključen prefers-reduced-motion). */
export const getLenis = () => lenis;

/**
 * Pomakni stranicu do elementa (glatko kad je pokret dopušten) i prebaci fokus na njega. Sekcija sa snap točkom
 * (lib/snap.ts, npr. Rezultati: ime Phoenixa na naslovu) vodi točno na tu točku.
 */
export function scrollToId(id: string) {
  const t = document.getElementById(id);
  if (!t) return false;
  const y = lenis ? navTarget(id) : null;
  if (lenis) lenis.scrollTo(y ?? t);
  else t.scrollIntoView();
  if (t.tabIndex < 0 && !t.hasAttribute("tabindex")) t.setAttribute("tabindex", "-1");
  t.focus({ preventScroll: true });
  return true;
}

export function SmoothScroll() {
  useEffect(() => {
    ScrollTrigger.config({ ignoreMobileResize: true });

    // Sve poveznice unutar stranice (#…) idu kroz istu funkciju: Lenis kad je pokret dopušten.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || !a.hash || a.pathname !== window.location.pathname) return;
      if (scrollToId(decodeURIComponent(a.hash.slice(1)))) e.preventDefault();
    };
    document.addEventListener("click", onClick);

    // fontovi i slike mijenjaju visine → osvježi okidače kad se sve učita
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    window.addEventListener("load", refresh);

    const cleanup = () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("load", refresh);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return cleanup;

    lenis = new Lenis({ lerp: 0.11 });
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis?.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      cleanup();
      gsap.ticker.remove(raf);
      lenis?.destroy();
      lenis = null;
    };
  }, []);

  return null;
}
