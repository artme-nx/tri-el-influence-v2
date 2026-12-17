"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { coverPx } from "@/lib/snap";
import { CLIENTS, clientShort } from "@/lib/site";
import { MQ_DESKTOP, cssNumber } from "@/lib/motion";

gsap.registerPlugin(ScrollTrigger);

/** Imena klijenata kao jedna skupina trake (ista oznaka za traku, sidro i redak u sceni klijenata). */
export function ClientGroup({ className = "" }: { className?: string }) {
  return (
    <ul className={`ticker__group ${className}`}>
      {CLIENTS.map((c) => (
        <li key={c.name} className="ticker__item">
          {clientShort(c)}
        </li>
      ))}
    </ul>
  );
}

/**
 * Tanka traka s klijentima (samo desktop s pokretom).
 * Pojavi se na kraju scene klijenata (vidi clients.tsx): popis se skupi i sleti na DNO ekrana,
 * gdje traka ostaje u oba smjera skrola i polako klizi. Puna tamna podloga i tanka linija gore.
 * U Kontaktu i footeru se spusti ispod ruba ekrana (samo transform), da ne prekriva formu ni gumbe.
 * Dekorativna je (aria-hidden): isti popis je u sekciji Klijenti kao pravi tekst.
 */
export function Ticker() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const clients = document.getElementById("klijenti");
    const contact = document.getElementById("kontakt");
    if (!el || !clients || !contact) return;
    const mm = gsap.matchMedia();
    mm.add(MQ_DESKTOP, () => {
      const track = el.querySelector(".ticker__track");
      const marquee = gsap.to(track, {
        xPercent: -50,
        ease: "none",
        duration: cssNumber("--ticker-duration", 90),
        repeat: -1,
        paused: true,
      });
      // imena su sletjela u traku (kraj vožnje klijenata, prije nego scena Phoenixa klizne preko): traka kreće kliziti
      const handoff = ScrollTrigger.create({
        trigger: clients,
        start: () => `bottom bottom+=${coverPx()}`,
        onEnter: () => marquee.play(),
        onLeaveBack: () => {
          marquee.pause();
          gsap.to(marquee, { time: 0, duration: 0.5, ease: "power2.out" });
        },
      });
      // Kontakt ulazi u kadar → traka se skloni (do kraja stranice); povratak gore → vrati se
      const away = (on: boolean) => el.classList.toggle("is-away", on);
      const hide = ScrollTrigger.create({
        trigger: contact,
        start: "top bottom",
        onEnter: () => away(true),
        onLeaveBack: () => away(false),
        onRefresh: (self) => away(self.scroll() > self.start),
      });
      return () => {
        el.classList.remove("is-away");
        handoff.kill();
        hide.kill();
        marquee.kill();
      };
    });
    return () => mm.revert();
  }, []);

  return (
    <div ref={ref} className="ticker" data-ticker aria-hidden="true">
      {/* nepomično, nevidljivo sidro: cilj za FLIP izračun u clients.tsx (traka se pomiče, sidro ne) */}
      <div className="ticker__anchor">
        <ClientGroup />
      </div>
      <div className="ticker__dock">
        <div className="ticker__track">
          <ClientGroup />
          <ClientGroup />
        </div>
      </div>
    </div>
  );
}
