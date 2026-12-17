"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CLIENTS } from "@/lib/site";
import { MQ_DESKTOP, MQ_MOBILE, cssNumber } from "@/lib/motion";
import { addSnap, pausePx, runPx, topY } from "@/lib/snap";

gsap.registerPlugin(ScrollTrigger);

/**
 * KLIJENTI — popis imena koji skrolom putuje odozdo prema gore.
 * Ime u sredini ekrana je izrazito veće i svijetlo; ostala su mala i prigušena. Kako se ime približava
 * sredini, glatko raste i posvjetljuje, a kad odlazi, smanjuje se i gasi (sve vezano uz skrol).
 *
 * Kako: sva imena su složena na veličini imena u sredini, a ostala se SMANJUJU transformom (tekst ostaje
 * oštar). Položaj svakog imena računa se iz jednog broja c (koje je ime u sredini, s decimalama), kao
 * „riblje oko“: razmaci se zbrajaju iz trenutnih visina, pa se imena nikad ne preklapaju i nema skokova.
 * Animiraju se samo transform (x, y, scale) i opacity (svijetli sloj imena).
 *
 * Popis stane na zadnjem imenu (Hotel Phoenix), veliko u sredini, i tu stoji (zastoj). Desktop: ostala imena odlete na svoja mjesta
 * u traci na dnu ekrana (sidro trake, vidi ticker.tsx), traka preuzima i ostaje do Kontakta; Phoenix ostaje u
 * sredini. Mobitel: ista scena, bez trake. Dalje ime Phoenixa jednim pokretom postane naslov prvog rezultata
 * (components/phoenix-handoff.tsx).
 * Smanjeno kretanje / bez JS-a: obični popis, pun kontrast.
 */
export function Clients() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = ref.current;
    const ticker = document.querySelector<HTMLElement>("[data-ticker]");
    if (!section || !ticker) return;
    const mm = gsap.matchMedia();

    const scene = (withStrip: boolean) => {
      const q = gsap.utils.selector(section);
      const stage = q(".clients__stage")[0] as HTMLElement;
      const title = q(".clients__title")[0] as HTMLElement;
      const items = q(".clients__item") as HTMLElement[];
      const glows = items.map((it) => it.querySelector<HTMLElement>(".lit__glow")!);
      const anchors = Array.from(ticker.querySelectorAll<HTMLElement>(".ticker__anchor .ticker__item"));
      const dock = ticker.querySelector(".ticker__dock")!;
      const last = items.length - 1;
      const clamp = gsap.utils.clamp(0, 1);
      const flyEase = gsap.parseEase("power3.inOut");
      // koliko „imena“ od sredine traje rast: 1 = ime je puno veliko točno u sredini, a susjed je tada već malen
      const REACH = 1;
      const bell = (d: number) => {
        const t = clamp(1 - Math.abs(d) / REACH);
        return t * t * (3 - 2 * t); // smoothstep: glatko, bez lomova
      };

      // mjere (bez transforma): visine imena na punoj veličini, početni položaj imena, sredina pozornice, ciljevi u traci
      type Geo = { rest: number; cy: number; h: number[]; gap: number; gapFocus: number; home: { x: number; y: number }[]; to: { x: number; y: number; s: number }[] };
      let geo: Geo | null = null;
      const list = q(".clients__list")[0] as HTMLElement;
      const measure = (): Geo => {
        const rest = cssNumber(withStrip ? "--clients-rest-scale" : "--clients-rest-scale-sm", 0.4);
        const h = items.map((it) => it.offsetHeight);
        const fontPx = parseFloat(getComputedStyle(items[0]).fontSize);
        // početak imena u koordinatama pozornice (pozornica je pri letu u traku poravnata s vrhom ekrana)
        const listLeft = list.getBoundingClientRect().left;
        let listTop = 0;
        for (let el: HTMLElement | null = list; el && el !== stage; el = el.offsetParent as HTMLElement | null) listTop += el.offsetTop;
        const home = items.map((it) => ({ x: listLeft + it.offsetLeft, y: listTop + it.offsetTop }));
        return {
          rest,
          cy: stage.clientHeight * 0.53,
          h,
          gap: fontPx * rest * 0.42,
          gapFocus: fontPx * 0.22,
          home,
          to: items.map((it, k) => {
            const a = anchors[k]?.getBoundingClientRect();
            if (!a) return { x: home[k].x, y: 0, s: rest };
            const cs = getComputedStyle(anchors[k]);
            return { x: a.left + parseFloat(cs.paddingLeft), y: a.top + a.height / 2 - h[k] / 2, s: parseFloat(cs.fontSize) / fontPx };
          }),
        };
      };
      const reset = () => (geo = null);
      ScrollTrigger.addEventListener("refreshInit", reset);

      // c: koje je ime u sredini (0 … last, s decimalama); k: napredak leta u traku (0 → 1)
      const state = { c: 0, k: 0 };
      const FLY = 0.9;
      const STAGGER = 0.1;
      // u traku lete sva imena osim zadnjeg (Phoenix ostaje u sredini)
      const FLY_ALL = FLY + (last - 1) * STAGGER;

      const render = () => {
        const g = (geo ??= measure());
        const b = items.map((_, i) => bell(i - state.c));
        const s = b.map((v) => g.rest + (1 - g.rest) * v);
        // položaji središta: zbrajaju se trenutne (smanjene) visine i razmaci, razmak raste uz ime u sredini
        const Y = [0];
        for (let i = 1; i <= last; i++) {
          Y[i] = Y[i - 1] + (g.h[i - 1] * s[i - 1]) / 2 + g.gap + g.gapFocus * Math.max(b[i - 1], b[i]) + (g.h[i] * s[i]) / 2;
        }
        const f = Math.floor(state.c);
        const at = f >= last ? Y[last] : Y[f] + (state.c - f) * (Y[f + 1] - Y[f]);
        items.forEach((it, i) => {
          // od donjeg prema gornjem: ime ispod sredine prvo kreće u traku; zadnje (Phoenix) ne leti
          const k = withStrip && i < last ? flyEase(clamp((state.k * FLY_ALL - (last - 1 - i) * STAGGER) / FLY)) : 0;
          const y = g.cy + Y[i] - at - g.h[i] / 2;
          const t = g.to[i];
          const o = g.home[i];
          gsap.set(it, {
            x: (t.x - o.x) * k,
            y: y - o.y + (t.y - y) * k,
            scale: s[i] + (t.s - s[i]) * k,
          });
          gsap.set(glows[i], { opacity: b[i] + (0.6 - b[i]) * k });
        });
      };

      const HOLD = 0.15; // kratki predah dok je ime u sredini
      /**
       * Vožnja (--clients-scroll) ima dva dijela s ZASTOJEM između (17. 12.): popis putuje do Phoenixa (LIST koraka),
       * zatim Phoenix u fokusu stoji --pause skrola (ništa se ne miče), a tek onda (desktop) ostala imena odlete u
       * traku (FLY_LEN) i scena Phoenixa klizne preko. Duljine u px: vožnja se dijeli u omjeru koraka.
       */
      const LIST = last;
      const FLY_LEN = withStrip ? 0.25 + FLY_ALL : 0;
      const run = () => runPx(section, stage);
      const listPx = () => (run() * LIST) / (LIST + FLY_LEN);
      const listEnd = () => topY(section) + listPx();
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: () => `+=${listPx()}`,
          scrub: true,
          invalidateOnRefresh: true,
          onRefresh: render,
        },
      });
      for (let i = 1; i <= last; i++) {
        tl.to(state, { c: i, duration: 1 - HOLD, ease: "sine.inOut", onUpdate: render }, i - 1 + HOLD);
      }
      let fly: gsap.core.Timeline | null = null;
      if (withStrip) {
        fly = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: () => listEnd() + pausePx(),
            end: () => `+=${run() - listPx()}`,
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
        fly
          .fromTo(title, { opacity: 1 }, { opacity: 0, duration: 0.3, ease: "none" }, 0)
          .fromTo(state, { k: 0 }, { k: 1, duration: FLY_ALL, ease: "none", onUpdate: render }, 0.25)
          // imena su sletjela na sidro: pretapanje u pravu traku (ista mjesta); Phoenix ostaje
          .fromTo(items.slice(0, last), { opacity: 1 }, { opacity: 0, duration: 0.2, ease: "none" }, 0.25 + FLY_ALL - 0.12)
          .fromTo(dock, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "none", immediateRender: false }, 0.25 + FLY_ALL - 0.12)
          .set({}, {}, FLY_LEN);
      }
      // snap: početak popisa (prvo ime u sredini), svako sljedeće ime u sredini (sredina predaha) i zastoj s Phoenixom
      // u fokusu (cilj poveznice „Klijenti“)
      const offSnap = addSnap(() => {
        const top = topY(section);
        const unit = listPx() / LIST;
        return [
          { y: top, name: "klijenti: početak" },
          ...items.slice(1, last).map((_, k) => ({ y: top + (k + 1 + HOLD / 2) * unit, name: `klijenti: ime ${k + 2} u sredini` })),
          { y: listEnd(), end: listEnd() + pausePx(), name: "klijenti: zastoj (Phoenix u fokusu)", nav: "klijenti" },
        ];
      });
      render();

      return () => {
        offSnap();
        ScrollTrigger.removeEventListener("refreshInit", reset);
        tl.scrollTrigger?.kill();
        tl.kill();
        fly?.scrollTrigger?.kill();
        fly?.kill();
        gsap.set([...items, ...glows, title], { clearProps: "transform,opacity" });
        if (withStrip) gsap.set(dock, { clearProps: "opacity" });
      };
    };

    mm.add(MQ_DESKTOP, () => scene(true));
    mm.add(MQ_MOBILE, () => scene(false));
    return () => mm.revert();
  }, []);

  return (
    <section ref={ref} id="klijenti" className="clients" aria-labelledby="klijenti-naslov">
      <div className="clients__stage">
        <h2 id="klijenti-naslov" className="section-title clients__title wrap">
          Klijenti i suradnje
        </h2>
        <div className="clients__viewport">
          <ul className="clients__list wrap">
            {CLIENTS.map((c, i) => (
              <li key={c.name} className="clients__item" data-handoff-from={i === CLIENTS.length - 1 || undefined}>
                <span className="clients__name">
                  <span className="lit__base">{c.name}</span>
                  <span className="lit__glow" aria-hidden="true">
                    {c.name}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
