"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { GALERIJA } from "@/lib/site";
import { IMAGES, fallback, srcSet } from "@/lib/utils";
import { addSnap, cssPx, pausePx, topY } from "@/lib/snap";

gsap.registerPlugin(ScrollTrigger);

const MQ_MOTION = "(prefers-reduced-motion: no-preference)";

/**
 * GALERIJA kadar 3 · PAŽNJA — plakat: ravna boja iz tokena, riječ PAŽNJA u Antonu okomito (čita se odozdo prema
 * gore) iza izrezane osobe, a donja dva slova („PA“) ponovljena ispred nje s prozirnošću. Izrez je napravio macOS
 * Vision (scripts/izrezi.swift), WebP s alfom: izjava pred mikrofonima (varijanta B, šetnja, maknuta 17. 12.).
 * Pokret (17. 12., 2× sporija slova): dok kadar klizne preko Događaja, osoba uđe zdesna, a riječ se lagano pomakne
 * (parallax). Kad kadar sjedne, slijedi vožnja (--poster-run): slova se dižu jedno po jedno odozdo (svako u svom
 * isječku), od P do A, a osoba i riječ nastave parallax. Slova se prije nisu ni vidjela: dizala su se dok je donji dio
 * riječi još bio ispod ekrana. Vožnja završi prije zastoja (--pause, lib/snap.ts), pa trake O nama uđu preko kadra.
 * Mobitel: isti redoslijed; plakat stoji na vrhu za vožnju i zastoj, tekstovi ispod njega se odskrolaju, pa pozornica
 * stoji poravnata dnom dok trake ulaze. Uz smanjeno kretanje sve stoji u završnom stanju.
 */
export function Poster() {
  const ref = useRef<HTMLDivElement>(null);
  const { poster } = GALERIJA;
  const letters = Array.from(poster.word);
  const fig = poster.figure;
  const { w, h } = IMAGES[fig.img];

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const q = gsap.utils.selector(root);
    const mm = gsap.matchMedia();
    mm.add(MQ_MOTION, () => {
      // slova stražnje i prednje riječi idu zajedno (prednja ima vidljiva samo donja dva)
      const back = q(".poster__drift--back .poster__letter");
      const front = q(".poster__drift--front .poster__letter");
      const pairs = back.map((b, i) => [b, front[i]]);
      const figs = q(".poster__figure");
      const words = q(".poster__drift");
      // 1. ulazak (kadar klizne preko prethodnog): osoba zdesna, riječ sporije; vw se preračuna pri osvježavanju
      const enter = gsap.timeline({
        defaults: { ease: "power2.out", immediateRender: true },
        scrollTrigger: {
          trigger: root,
          start: "top bottom",
          end: "top top",
          scrub: true,
          invalidateOnRefresh: true,
        },
      });
      enter
        .fromTo(figs, { x: () => innerWidth * 0.09, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 1 }, 0)
        .fromTo(words, { x: () => innerWidth * 0.035 }, { x: 0, duration: 1 }, 0);
      // 2. vožnja (kadar stoji): slova jedno po jedno, P dolje prvo. Svako se diže LETTER vožnje, sljedeće kreće GAP
      //    kasnije (prije 17. 12.: oko 17 i 5 svh skrola, sad oko 34 i 10 svh na desktopu, 30 i 9 na mobitelu)
      const LETTER = 0.4;
      const GAP = (1 - LETTER) / (pairs.length - 1);
      const run = gsap.timeline({
        defaults: { ease: "none", immediateRender: true },
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: () => `+=${cssPx("--poster-run")}`,
          scrub: true,
          invalidateOnRefresh: true,
        },
      });
      pairs.forEach((pair, i) =>
        run.fromTo(pair, { xPercent: -105 }, { xPercent: 0, duration: LETTER, ease: "power2.out" }, i * GAP),
      );
      // osoba i riječ lagano nastave (parallax), riječ sporije
      run
        .fromTo(figs, { x: 0 }, { x: () => innerWidth * -0.016, duration: 1, immediateRender: false }, 0)
        .fromTo(words, { x: 0 }, { x: () => innerWidth * -0.006, duration: 1, immediateRender: false }, 0);
      // zastoj: PAŽNJA cijela, osoba na mjestu; traje do trenutka kad trake O nama krenu ulaziti (na mobitelu uključuje
      // i slobodan skrol kroz tekstove ispod plakata)
      const next = root.closest(".galerija")?.nextElementSibling as HTMLElement | null;
      const offSnap = addSnap(() => {
        const y = topY(root) + cssPx("--poster-run");
        const end = next ? topY(next) : y + pausePx();
        return [
          {
            y,
            end,
            free: end - y > pausePx() + 2,
            name: "pažnja: zastoj (riječ cijela)",
          },
        ];
      });
      return () => {
        offSnap();
        enter.scrollTrigger?.kill();
        enter.kill();
        run.scrollTrigger?.kill();
        run.kill();
      };
    });
    return () => mm.revert();
  }, []);

  // drift (parallax) je omotač: sama riječ ima CSS okret, koji GSAP ne smije prepisati
  const word = (front: boolean) => (
    <div className={`poster__drift poster__drift--${front ? "front" : "back"}`} aria-hidden={front || undefined}>
      <p className="poster__word">
        {/* čitač ekrana čita riječ jednom (slova su samo slika) */}
        {!front && <span className="sr-only">Pažnja</span>}
        {letters.map((l, i) => (
          <span key={i} className={`poster__clip${front && i >= poster.front ? " is-hidden" : ""}`} aria-hidden="true">
            <span className="poster__letter">{l}</span>
          </span>
        ))}
      </p>
    </div>
  );

  return (
    <div ref={ref} className="kadar kadar--pin kadar--poster">
      <div className="kadar__stage poster" data-stage-fit>
        {/* mobitel: omotač drži plakat na vrhu za vožnju i zastoj (globals.css); desktop: display: contents */}
        <div className="poster__pin">
          <div className="poster__art">
            {word(false)}
            <div className="poster__figure">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={fallback(fig.img)}
                srcSet={srcSet(fig.img, "webp")}
                sizes="(min-width: 64rem) 68vh, 50vh"
                width={w}
                height={h}
                alt={fig.alt}
                loading="lazy"
                decoding="async"
                className="poster__img"
              />
            </div>
            {word(true)}
          </div>
        </div>
        <p className="poster__lead">
          {poster.lead.map((l) => (
            <span key={l}>{l}</span>
          ))}
        </p>
        <p className="poster__side">
          <span className="poster__line" aria-hidden="true" />
          <span className="poster__vertical">{poster.side}</span>
        </p>
        <p className="poster__slogan">
          <span className="poster__vertical">{poster.slogan}</span>
        </p>
        <p className="poster__close">
          {poster.close.map((l) => (
            <span key={l}>{l}</span>
          ))}
        </p>
      </div>
    </div>
  );
}
