"use client";

import { useEffect } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Zadnja komponenta na stranici: kad su sve scene postavile svoje okidače (i galerija svoju duljinu),
 * jednom osvježi i poreda sve ScrollTriggere po položaju na stranici.
 *
 * Uz to mjeri pozornice s atributom data-stage-fit i upisuje im visinu (--stage-h): pozornica viša od ekrana
 * (mobitel: rezultat, PAŽNJA s tekstovima, O nama na vrlo niskom ekranu) stoji poravnata DNOM (globals.css), pa se
 * prvo slobodno odskrola do kraja, a tek onda stoji dok sljedeća sekcija klizne preko nje. Pozornica visine ekrana
 * stoji na vrhu kao i prije. Mijenja se samo top ljepljivog elementa, ne raspored, pa okidači ostaju točni.
 */
export function ScrollRefresh() {
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });
    const stages = Array.from(document.querySelectorAll<HTMLElement>("[data-stage-fit]"));
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const el = e.target as HTMLElement;
        el.style.setProperty("--stage-h", `${Math.ceil(el.offsetHeight)}px`);
      }
    });
    stages.forEach((el) => ro.observe(el));
    return () => {
      cancelAnimationFrame(id);
      ro.disconnect();
      stages.forEach((el) => el.style.removeProperty("--stage-h"));
    };
  }, []);
  return null;
}
